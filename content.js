/*
 * Saudador para Gmail
 * Copyright (C) 2026 Thiago Rodrigues (thiagusr)
 *
 * Este programa é software livre: você pode redistribuí-lo e/ou modificá-lo
 * sob os termos da Licença Pública Geral GNU (GNU GPL), versão 3.
 * Veja o arquivo LICENSE ou <https://www.gnu.org/licenses/gpl-3.0.html>.
 *
 * content.js — roda dentro do Gmail. Coloca o botão no final da mensagem aberta
 * e preenche a resposta com a saudação do horário + nome + uma das frases
 * (ex.: "Bom dia, Alice:" + "Sua produção foi recebida.").
 * As frases são usadas uma por vez, na ordem, voltando à primeira depois da última.
 *
 * Ordem para descobrir o nome:
 *   1) nome do remetente no e-mail      -> botão AZUL  (sem ✏️)
 *   2) nome detectado na assinatura     -> botão VERDE (com ✏️)
 *   3) nada encontrado (só a saudação)  -> botão ROXO  (com ✏️)
 * Nomes que contêm um termo da lista de ignorados nunca são usados.
 */
(() => {
    const C = self.SaudadorComum;
    if (!C) {
        console.warn('Saudador: padroes.js não foi carregado antes do content.js');
        return;
    }

    // Se já houver uma cópia rodando nesta aba (ex.: extensão atualizada), ela é desligada
    if (window.__saudador && typeof window.__saudador.desligar === 'function') {
        try { window.__saudador.desligar(); } catch (e) { /* cópia antiga sem acesso */ }
    }

    const ID_CONTAINER = 'saudador-container';
    const ID_BOTAO = 'saudador-botao';
    const ID_EDITAR = 'saudador-editar';
    const ID_EDITOR = 'saudador-editor';
    const ID_AVISO = 'saudador-aviso';

    const estado = {
        termos: new Set(C.LISTA_PADRAO.map(C.normalizarTermo)), // lista de ignorados em uso
        saudacoes: C.SAUDACOES_PADRAO.map(p => ({ ...p })),     // períodos de saudação
        frases: C.FRASES_PADRAO.slice(),                         // frases da resposta
        despedidas: C.DESPEDIDAS_PADRAO.slice().sort((a, b) => b.length - a.length), // mais longas primeiro
        proximaFrase: 0,                                         // posição da próxima frase
        manual: null,      // { chave, nome } — nome informado no ✏️ para a mensagem aberta
        observer: null,
        intervalo: null,
        ouvinteStorage: null,
        ativo: true
    };

    // =====================================================================
    // === SAUDAÇÃO DE ACORDO COM O HORÁRIO ===
    // =====================================================================
    function obterSaudacao(data = new Date()) {
        return C.saudacaoDoHorario(estado.saudacoes, data);
    }

    // Frase que será usada na próxima resposta (sem avançar)
    function fraseDaVez() {
        const frases = estado.frases.length ? estado.frases : C.FRASES_PADRAO;
        const indice = estado.proximaFrase % frases.length;
        return { indice, frase: frases[indice], total: frases.length };
    }

    // Depois de usar uma frase, a próxima resposta usa a seguinte
    async function avancarFrase(indiceUsado, total) {
        estado.proximaFrase = (indiceUsado + 1) % total;
        await C.definirProximaFrase(estado.proximaFrase);
    }

    // "Linha 1\nLinha 2" -> "Linha 1<br>Linha 2", com o texto escapado
    function fraseEmHTML(frase) {
        return frase.split('\n').map(escaparHTML).join('<br>');
    }

    // =====================================================================
    // === UTILITÁRIOS DE TEXTO ===
    // =====================================================================
    const normalizar = C.normalizar;

    // "aLICE" -> "Alice"; "ALICE" -> "Alice"
    function capitalizar(palavra) {
        return palavra
            .toLowerCase()
            .replace(/(^|[-'])(\p{L})/gu, (_, sep, letra) => sep + letra.toUpperCase());
    }

    function escaparHTML(texto) {
        return texto.replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    // Títulos que são pulados para pegar o nome de verdade (ex.: "Dra. Alice" -> "Alice")
    const TITULOS = ['dr', 'dra', 'sr', 'sra', 'srta', 'prof', 'profa', 'eng', 'enf'];

    // Partículas de nome que podem vir em minúsculas ("Alice da Silva")
    const CONECTORES = ['da', 'de', 'do', 'das', 'dos', 'e', 'di', 'du', 'del'];

    // Verdadeiro se o texto contém algum termo da lista de ignorados
    // (palavra inteira; termos com espaço são procurados como expressão)
    function temTermoIgnorado(texto) {
        const palavras = normalizar(texto)
            .split(/\s+/)
            .map(p => p.replace(/^[.,;:()"'!?]+|[.,;:()"'!?]+$/g, ''))
            .filter(Boolean);
        if (!palavras.length) return false;
        const frase = ' ' + palavras.join(' ') + ' ';
        for (const termo of estado.termos) {
            if (termo.includes(' ') ? frase.includes(' ' + termo + ' ') : palavras.includes(termo)) {
                return true;
            }
        }
        return false;
    }

    function ehTitulo(palavra) {
        return TITULOS.includes(normalizar(palavra).replace(/\./g, ''));
    }

    // Tira um primeiro nome de um trecho ("Dra. Alice" -> "Alice")
    function nomeDoSegmento(segmento) {
        const palavras = segmento.split(/\s+/).filter(Boolean);
        if (!palavras.length) return null;
        if (temTermoIgnorado(segmento)) return null;

        const primeira = palavras.find(p => !ehTitulo(p));
        if (!primeira) return null;

        // Siglas sozinhas em maiúsculas (ex.: "SMS", "CGVS") não são nome de pessoa
        if (palavras.length === 1 && /^\p{Lu}{2,5}$/u.test(primeira)) return null;

        // Pelo menos 2 letras, só letras/hífen/apóstrofo
        if (!/^\p{L}[\p{L}'-]+$/u.test(primeira)) return null;

        return capitalizar(primeira);
    }

    // Recebe um nome (do e-mail ou da assinatura) e devolve o primeiro nome, ou null.
    // checarEmail: descarta quando o "nome" é só o e-mail ou o começo dele.
    function extrairPrimeiroNome(texto, email, checarEmail = true) {
        if (!texto) return null;

        let nome = texto.replace(/["<>\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
        if (!nome || nome.includes('@')) return null;

        if (checarEmail && email) {
            const parteLocal = email.split('@')[0];
            if (nome === parteLocal || nome.replace(/\s+/g, '') === parteLocal) return null;
        }

        // Formato "Sobrenome, Nome" -> usa o que vem depois da vírgula
        if (nome.includes(',')) {
            const depois = nome.split(',')[1].trim();
            if (depois) nome = depois;
        }

        // "Empresa X - Alice" / "Alice | Faturamento" / "Alice (Empresa X)"
        const segmentos = nome.split(/\s+[-–—|\/]\s+|\s*\|\s*|[()]/).map(s => s.trim()).filter(Boolean);
        for (const seg of segmentos) {
            const n = nomeDoSegmento(seg);
            if (n) return n;
        }
        return null;
    }

    // =====================================================================
    // === REMETENTE DA MENSAGEM ===
    // =====================================================================

    // E-mail da própria conta (está no título da aba: "Assunto - alice@gmail.com - Gmail")
    function obterMeuEmail() {
        const m = document.title.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
        return m ? m[0].toLowerCase() : null;
    }

    // Última mensagem aberta que não seja da própria conta
    function obterRemetente() {
        const meuEmail = obterMeuEmail();
        const remetentes = Array.from(document.querySelectorAll('[role="main"] span.gD[email]'));

        for (let i = remetentes.length - 1; i >= 0; i--) {
            const el = remetentes[i];
            const email = (el.getAttribute('email') || '').toLowerCase();
            if (!email || (meuEmail && email === meuEmail)) continue;
            return {
                el,
                email,
                nomeExibicao: (el.getAttribute('name') || el.textContent || '').trim()
            };
        }
        return null;
    }

    // =====================================================================
    // === NOME PELA ASSINATURA ===
    // =====================================================================
    function obterCorpoDaMensagem(elRemetente) {
        const mensagem = elRemetente.closest('.adn') || elRemetente.closest('.gs') ||
                         elRemetente.closest('[role="listitem"]');
        return mensagem ? mensagem.querySelector('.a3s') : null;
    }

    // Texto com as quebras de linha (innerText não funciona em nós fora da página)
    function textoComQuebras(no) {
        let saida = '';
        for (const filho of no.childNodes) {
            if (filho.nodeType === Node.TEXT_NODE) {
                saida += filho.nodeValue;
            } else if (filho.nodeType === Node.ELEMENT_NODE) {
                const tag = filho.tagName;
                if (tag === 'BR') { saida += '\n'; continue; }
                if (tag === 'STYLE' || tag === 'SCRIPT') continue;
                const bloco = /^(DIV|P|LI|TR|TD|TABLE|H[1-6]|UL|OL|SECTION|BLOCKQUOTE)$/.test(tag);
                if (bloco) saida += '\n';
                saida += textoComQuebras(filho);
                if (bloco) saida += '\n';
            }
        }
        return saida;
    }

    function linhasDe(no) {
        return textoComQuebras(no)
            .split('\n')
            .map(l => l.replace(/ /g, ' ').replace(/\s+/g, ' ').trim())
            .filter(Boolean);
    }

    // Início de mensagem citada (resposta anterior) — dali para baixo é ignorado
    const INICIO_CITACAO = /^(em .+ escreveu:?|on .+ wrote:?|de:\s|from:\s|enviad[oa]:\s|sent:\s|-{2,}\s*(mensagem original|original message)|_{5,}|enviado do meu|sent from my)/i;

    // Se a linha começa com uma palavra de despedida da lista (ex.: "Att, Alice"),
    // devolve o que vem depois dela ("Alice", ou "" se não houver nada).
    // Devolve null se a linha não começa com despedida.
    const SEPARADOR = /[\s,.!:;\-–—]/;
    function casarDespedida(linha) {
        const original = linha.normalize('NFC');
        const comparavel = normalizar(original); // mesmo tamanho do original em NFC
        for (const termo of estado.despedidas) {  // já ordenadas da mais longa para a mais curta
            if (!comparavel.startsWith(termo)) continue;
            const seguinte = comparavel.charAt(termo.length);
            if (seguinte === '' || SEPARADOR.test(seguinte) || SEPARADOR.test(termo.slice(-1))) {
                return original.slice(termo.length).replace(/^[\s,.!:;\-–—]+/, '').trim();
            }
        }
        return null;
    }

    function definirDespedidas(lista) {
        estado.despedidas = lista.slice().sort((a, b) => b.length - a.length);
    }

    // Se a linha parece um nome de pessoa, devolve o trecho do nome
    function pareceNome(linha) {
        if (!linha) return null;
        let s = linha.split(/\s+[-–—|\/]\s+|\s*\|\s*/)[0];
        s = s.replace(/^[^\p{L}]+/u, '').replace(/[^\p{L}.]+$/u, '').trim();

        if (s.length < 3 || s.length > 60) return null;
        if (/[\d@:]/.test(s) || /https?|www\./i.test(s)) return null;
        if (temTermoIgnorado(s)) return null;

        const palavras = s.split(/\s+/).filter(p => !ehTitulo(p));
        if (!palavras.length || palavras.length > 5) return null;
        if (CONECTORES.includes(palavras[0].toLowerCase())) return null;

        for (const p of palavras) {
            if (CONECTORES.includes(p.toLowerCase())) continue;
            if (!/^\p{Lu}[\p{L}'-]*\.?$/u.test(p)) return null; // inicial maiúscula
        }
        if (palavras.length === 1 && (palavras[0].length < 3 || /^\p{Lu}{2,5}$/u.test(palavras[0]))) {
            return null;
        }
        return s;
    }

    function nomePelaAssinatura(elRemetente, email) {
        try {
            const corpo = obterCorpoDaMensagem(elRemetente);
            if (!corpo) return null;

            const clone = corpo.cloneNode(true);
            clone.querySelectorAll(`.gmail_quote, blockquote, .gmail_extra, #${ID_CONTAINER}`)
                 .forEach(e => e.remove());

            // a) Assinatura configurada no Gmail
            const assinatura = clone.querySelector('.gmail_signature');
            if (assinatura) {
                for (const linha of linhasDe(assinatura).slice(0, 3)) {
                    const trecho = pareceNome(linha);
                    if (trecho) {
                        const n = extrairPrimeiroNome(trecho, email, false);
                        if (n) return n;
                    }
                }
            }

            // b) Linha depois de "Att", "Atenciosamente", "Obrigada"...
            let linhas = linhasDe(clone);
            const corte = linhas.findIndex(l => INICIO_CITACAO.test(l));
            if (corte >= 0) linhas = linhas.slice(0, corte);

            let candidato = null; // fica com a última despedida que tiver nome
            linhas.forEach((linha, i) => {
                const resto = casarDespedida(linha);
                if (resto === null) return;
                for (const l of [resto].concat(linhas.slice(i + 1, i + 4))) {
                    const trecho = pareceNome(l);
                    if (trecho) {
                        const n = extrairPrimeiroNome(trecho, email, false);
                        if (n) { candidato = n; return; }
                    }
                }
            });
            return candidato;
        } catch (erro) {
            console.warn('Saudador: falha ao ler a assinatura:', erro);
            return null;
        }
    }

    // =====================================================================
    // === DETECÇÃO DO NOME (ordem 1 → 2 → 3) ===
    // =====================================================================
    function chaveDaMensagem(remetente) {
        return remetente ? `${location.hash}|${remetente.email}` : null;
    }

    function detectarNome() {
        const remetente = obterRemetente();
        if (!remetente) return { remetente: null, nome: null, fonte: 'nenhum' };

        const doEmail = extrairPrimeiroNome(remetente.nomeExibicao, remetente.email);
        if (doEmail) return { remetente, nome: doEmail, fonte: 'email' };

        const daAssinatura = nomePelaAssinatura(remetente.el, remetente.email);
        if (daAssinatura) return { remetente, nome: daAssinatura, fonte: 'assinatura', sugerido: daAssinatura };

        return { remetente, nome: null, fonte: 'nenhum' };
    }

    // Detecção + nome informado no ✏️ (só vale para a mensagem aberta, e só em 2 e 3)
    function resolverNome() {
        const d = detectarNome();
        const chave = chaveDaMensagem(d.remetente);
        if (d.fonte !== 'email' && estado.manual && estado.manual.chave === chave) {
            return { ...d, nome: estado.manual.nome || null, manual: true };
        }
        return d;
    }

    // =====================================================================
    // === AVISO RÁPIDO (rodapé) ===
    // =====================================================================
    function mostrarAviso(texto) {
        document.getElementById(ID_AVISO)?.remove();
        const aviso = criarEl('div', {
            position: 'fixed', left: '50%', bottom: '28px', transform: 'translateX(-50%)',
            backgroundColor: '#323232', color: 'white', padding: '10px 18px', borderRadius: '8px',
            fontFamily: 'Arial, sans-serif', fontSize: '14px', zIndex: '100000',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
        }, texto);
        aviso.id = ID_AVISO;
        document.body.appendChild(aviso);
        setTimeout(() => aviso.remove(), 3500);
    }

    // =====================================================================
    // === JANELA DO ✏️ (somente casos 2 e 3) ===
    // =====================================================================
    function criarEl(tag, estilo, texto) {
        const el = document.createElement(tag);
        if (estilo) Object.assign(el.style, estilo);
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    function estiloBotao(cor, corTexto = 'white') {
        return {
            backgroundColor: cor, color: corTexto,
            border: cor === 'white' ? '1px solid #dadce0' : 'none',
            borderRadius: '16px', padding: '7px 14px', fontSize: '13px', fontWeight: 'bold',
            cursor: 'pointer', fontFamily: 'Arial, sans-serif'
        };
    }

    function abrirEditorDeNome() {
        if (document.getElementById(ID_EDITOR)) return;
        const atual = resolverNome();
        const remetente = atual.remetente;
        if (!remetente) {
            alert('Não encontrei o remetente desta mensagem.');
            return;
        }
        if (atual.fonte === 'email') return; // caso 1 não tem edição

        const chave = chaveDaMensagem(remetente);

        const fundo = criarEl('div', {
            position: 'fixed', inset: '0', backgroundColor: 'rgba(0,0,0,0.35)', zIndex: '99999',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
        });
        fundo.id = ID_EDITOR;

        const caixa = criarEl('div', {
            backgroundColor: 'white', borderRadius: '12px', padding: '20px 22px', width: '420px',
            maxWidth: '90vw', boxShadow: '0 8px 24px rgba(0,0,0,0.3)', fontFamily: 'Arial, sans-serif',
            color: '#202124', fontSize: '14px'
        });

        caixa.appendChild(criarEl('div', { fontSize: '16px', fontWeight: 'bold', marginBottom: '6px' },
            'Nome para a saudação'));
        caixa.appendChild(criarEl('div', { color: '#5f6368', marginBottom: '12px', wordBreak: 'break-all' },
            `${remetente.nomeExibicao || '(sem nome no e-mail)'} <${remetente.email}>`));

        const info = atual.fonte === 'assinatura'
            ? `Detectado na assinatura: ${atual.sugerido}`
            : 'Nenhum nome encontrado no e-mail nem na assinatura.';
        caixa.appendChild(criarEl('div', {
            backgroundColor: atual.fonte === 'assinatura' ? '#e6f4ea' : '#f3e8fd',
            borderRadius: '8px', padding: '8px 10px', marginBottom: '12px', fontSize: '13px'
        }, info));

        const campo = criarEl('input', {
            width: '100%', boxSizing: 'border-box', padding: '9px 10px', fontSize: '15px',
            border: '1px solid #4285f4', borderRadius: '8px', marginBottom: '6px', outline: 'none'
        });
        campo.type = 'text';
        campo.maxLength = 40;
        campo.value = atual.nome || '';
        campo.placeholder = 'Ex.: Alice';
        caixa.appendChild(campo);

        caixa.appendChild(criarEl('div', { color: '#5f6368', fontSize: '12px', marginBottom: '12px' },
            'Vale só para esta mensagem • Enter confirma • Esc cancela • vazio = só a saudação'));

        // Ignorar o texto do campo para sempre
        const btnIgnorar = criarEl('button', {
            ...estiloBotao('white', '#c5221f'), width: '100%', marginBottom: '14px', textAlign: 'left'
        });
        const atualizarBtnIgnorar = () => {
            const termo = C.normalizarTermo(campo.value);
            btnIgnorar.disabled = !termo;
            btnIgnorar.style.opacity = termo ? '1' : '0.5';
            btnIgnorar.style.cursor = termo ? 'pointer' : 'default';
            btnIgnorar.textContent = termo
                ? `🚫 Nunca usar “${termo}” como nome`
                : '🚫 Nunca usar como nome (digite o termo no campo)';
        };
        atualizarBtnIgnorar();
        campo.addEventListener('input', atualizarBtnIgnorar);
        caixa.appendChild(btnIgnorar);

        const linhaBotoes = criarEl('div', { display: 'flex', gap: '8px', justifyContent: 'flex-end' });
        const btnCancelar = criarEl('button', estiloBotao('white', '#202124'), 'Cancelar');
        const btnUsar = criarEl('button', estiloBotao('#4285f4'), 'Usar este nome');
        linhaBotoes.append(btnCancelar, btnUsar);
        caixa.appendChild(linhaBotoes);

        fundo.appendChild(caixa);
        document.body.appendChild(fundo);
        campo.focus();
        campo.select();

        const fechar = () => fundo.remove();

        const usar = () => {
            estado.manual = { chave, nome: campo.value.replace(/\s+/g, ' ').trim() };
            fechar();
            atualizarBotao();
        };

        btnUsar.addEventListener('click', usar);
        btnCancelar.addEventListener('click', fechar);
        fundo.addEventListener('mousedown', e => { if (e.target === fundo) fechar(); });

        btnIgnorar.addEventListener('click', async () => {
            if (btnIgnorar.disabled) return;
            try {
                const termo = await C.adicionarTermoIgnorar(campo.value);
                if (termo) estado.termos.add(termo);
                // O nome informado antes também deixa de valer, para refazer a detecção
                if (estado.manual && estado.manual.chave === chave) estado.manual = null;
                fechar();
                atualizarBotao();
                mostrarAviso(`“${termo}” foi para a lista de ignorados`);
            } catch (erro) {
                console.error('Saudador:', erro);
                alert('Não foi possível salvar na lista de ignorados.\n' + erro.message);
            }
        });

        // Teclas ficam só na janela (não disparam atalhos do Gmail)
        ['keydown', 'keypress', 'keyup'].forEach(tipo => {
            fundo.addEventListener(tipo, e => {
                e.stopPropagation();
                if (tipo !== 'keydown') return;
                if (e.key === 'Enter') { e.preventDefault(); usar(); }
                if (e.key === 'Escape') { e.preventDefault(); fechar(); }
            });
        });
    }

    // =====================================================================
    // === BOTÃO NO FINAL DA MENSAGEM ===
    // =====================================================================
    const CORES = {
        email:      { base: '#4285f4', hover: '#3367d6', clique: '#2851a3' }, // azul
        assinatura: { base: '#188038', hover: '#137333', clique: '#0d652d' }, // verde
        nenhum:     { base: '#8e24aa', hover: '#7b1fa2', clique: '#6a1b9a' }  // roxo
    };

    const DICAS = {
        email: 'Nome tirado do remetente do e-mail',
        assinatura: 'Nome detectado na assinatura — use ✏️ para corrigir',
        nenhum: 'Nenhum nome encontrado: a resposta sai só com a saudação — use ✏️ para informar um nome',
        manual: 'Nome informado por você para esta mensagem — use ✏️ para mudar'
    };

    function atualizarBotao() {
        const botao = document.getElementById(ID_BOTAO);
        const lapis = document.getElementById(ID_EDITAR);
        if (!botao) return;

        const r = resolverNome();
        const cor = CORES[r.fonte];
        botao.dataset.fonte = r.fonte;
        botao.style.backgroundColor = cor.base;
        botao.textContent = `✅ Responder com Recebido (${r.nome || 'só saudação'})`;
        const { frase, indice, total } = fraseDaVez();
        const previa = `${obterSaudacao()}${r.nome ? ', ' + r.nome : ''}: ${frase.replace(/\n/g, ' ')}`;
        botao.title = [
            r.manual ? DICAS.manual : DICAS[r.fonte],
            r.remetente ? r.remetente.email : '',
            `Prévia: ${previa}` + (total > 1 ? ` (frase ${indice + 1} de ${total})` : '')
        ].filter(Boolean).join('\n');

        if (lapis) {
            lapis.style.display = r.fonte === 'email' ? 'none' : 'inline-block';
            lapis.title = 'Informar ou corrigir o nome desta mensagem';
        }
    }

    function adicionarBotao() {
        document.getElementById(ID_CONTAINER)?.remove();

        const conteudo = document.querySelector('[role="main"] .a3s, [role="main"] .ii');
        if (!conteudo) return false;

        const container = criarEl('div', { display: 'flex', gap: '8px', alignItems: 'center', marginTop: '30px' });
        container.id = ID_CONTAINER;

        const botao = criarEl('button', {
            backgroundColor: CORES.email.base,
            color: 'white',
            fontSize: '14px',
            fontWeight: 'bold',
            padding: '10px 16px',
            borderRadius: '20px',
            border: 'none',
            cursor: 'pointer',
            maxWidth: '380px',
            textAlign: 'center',
            fontFamily: 'Arial, sans-serif',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            transition: 'all 0.2s ease'
        }, '✅ Responder com Recebido');
        botao.id = ID_BOTAO;

        const corAtual = () => CORES[botao.dataset.fonte] || CORES.email;

        botao.addEventListener('mouseover', () => {
            botao.style.backgroundColor = corAtual().hover;
            botao.style.transform = 'translateY(-2px)';
            botao.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
        });
        botao.addEventListener('mouseout', () => {
            botao.style.backgroundColor = corAtual().base;
            botao.style.transform = 'translateY(0)';
            botao.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
        });
        botao.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            botao.style.backgroundColor = corAtual().clique;
            botao.style.transform = 'translateY(1px)';
            responder();
            setTimeout(() => {
                botao.style.backgroundColor = corAtual().base;
                botao.style.transform = 'translateY(0)';
            }, 300);
        });

        const lapis = criarEl('button', {
            backgroundColor: 'white',
            border: '1px solid #dadce0',
            borderRadius: '50%',
            width: '38px',
            height: '38px',
            fontSize: '16px',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
            flexShrink: '0',
            display: 'none'
        }, '✏️');
        lapis.id = ID_EDITAR;
        lapis.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            abrirEditorDeNome();
        });

        container.append(botao, lapis);
        conteudo.appendChild(container);
        atualizarBotao();
        return true;
    }

    // =====================================================================
    // === OBSERVA O GMAIL PARA SABER QUANDO UMA MENSAGEM É ABERTA ===
    // =====================================================================
    function iniciarObservador() {
        let ultimoConteudo = null;

        estado.observer = new MutationObserver(() => {
            const conteudo = document.querySelector('[role="main"] .a3s, [role="main"] .ii');
            if (conteudo && conteudo !== ultimoConteudo) {
                ultimoConteudo = conteudo;
                setTimeout(adicionarBotao, 500); // espera o conteúdo terminar de carregar
            }
        });
        estado.observer.observe(document.body, { childList: true, subtree: true });

        // Confere de tempos em tempos se o botão continua lá
        estado.intervalo = setInterval(() => {
            const container = document.getElementById(ID_CONTAINER);
            const conteudo = document.querySelector('[role="main"] .a3s, [role="main"] .ii');
            if (conteudo && !container) adicionarBotao();
            if (container && !conteudo) container.remove();
        }, 2000);

        // Configurações alteradas pelo ícone (ou em outro computador)
        estado.ouvinteStorage = async (mudancas, area) => {
            let mudou = false;
            if (area === 'sync' && mudancas[C.CHAVE_IGNORAR]) {
                estado.termos = new Set(await C.lerListaIgnorar());
                mudou = true;
            }
            if (area === 'sync' && mudancas[C.CHAVE_SAUDACOES]) {
                estado.saudacoes = await C.lerSaudacoes();
                mudou = true;
            }
            if (area === 'sync' && mudancas[C.CHAVE_DESPEDIDAS]) {
                definirDespedidas(await C.lerDespedidas());
                mudou = true;
            }
            if (area === 'sync' && mudancas[C.CHAVE_FRASES]) {
                estado.frases = await C.lerFrases();
                mudou = true;
            }
            if (area === 'local' && mudancas[C.CHAVE_PROXIMA_FRASE]) {
                estado.proximaFrase = await C.lerProximaFrase();
                mudou = true;
            }
            if (mudou) atualizarBotao();
        };
        try {
            chrome.storage.onChanged.addListener(estado.ouvinteStorage);
        } catch (erro) {
            console.warn('Saudador: não foi possível acompanhar a lista de ignorados:', erro);
        }

        adicionarBotao();
    }

    function desligar() {
        estado.ativo = false;
        estado.observer?.disconnect();
        clearInterval(estado.intervalo);
        try { chrome.storage.onChanged.removeListener(estado.ouvinteStorage); } catch (e) { /* ok */ }
        document.getElementById(ID_CONTAINER)?.remove();
        document.getElementById(ID_EDITOR)?.remove();
    }

    // =====================================================================
    // === AUXILIARES DO GMAIL ===
    // =====================================================================
    function gmailCarregado() {
        return document.readyState === 'complete' && document.querySelector('[role="navigation"]');
    }

    function cliqueReal(elemento) {
        if (!elemento) return false;
        try {
            for (const tipo of ['mouseover', 'mousedown', 'mouseup', 'click']) {
                elemento.dispatchEvent(new MouseEvent(tipo, {
                    bubbles: true, cancelable: true, view: window,
                    buttons: tipo === 'mousedown' || tipo === 'mouseup' ? 1 : 0
                }));
            }
            elemento.click();
            return true;
        } catch (erro) {
            console.warn('Saudador: erro no clique:', erro);
            return false;
        }
    }

    const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));

    function primeiroVisivel(seletores) {
        for (const seletor of seletores) {
            const el = document.querySelector(seletor);
            if (el && el.offsetParent !== null) return el;
        }
        return null;
    }

    // =====================================================================
    // === FUNÇÃO PRINCIPAL: PREENCHE A RESPOSTA (não envia) ===
    // =====================================================================
    async function responder() {
        await esperar(300);

        if (!gmailCarregado()) {
            for (let i = 0; i < 10 && !gmailCarregado(); i++) await esperar(300);
        }

        try {
            // Nome definido antes de abrir a resposta
            const { nome, fonte, manual } = resolverNome();
            console.log('Saudador: nome', nome || '(nenhum)', '- origem:', manual ? 'manual' : fonte);

            const seletoresResponder = [
                'div[aria-label="Responder"]',
                'div[aria-label="Reply"]',
                'div[data-tooltip="Responder"]',
                'div[data-tooltip="Reply"]',
                'span[role="link"][data-tooltip="Responder"]',
                '.ams',
                'div[guidedhelpid="reply_button"]'
            ];

            let botaoResponder = primeiroVisivel(seletoresResponder);
            if (!botaoResponder) {
                await esperar(200);
                botaoResponder = primeiroVisivel(seletoresResponder);
            }
            if (!botaoResponder) {
                alert('Nenhuma mensagem aberta ou botão Responder não encontrado');
                return;
            }

            cliqueReal(botaoResponder);
            await esperar(800); // espera o editor e a assinatura carregarem

            const seletoresEditor = [
                'div[aria-label="Corpo da mensagem"]',
                'div[aria-label="Message Body"]',
                'div[role="textbox"]',
                '.editable',
                '[contenteditable="true"]',
                '.Am.Al.editable'
            ];

            let editor = primeiroVisivel(seletoresEditor);
            if (!editor) {
                await esperar(500);
                editor = primeiroVisivel(seletoresEditor);
            }
            if (!editor) {
                alert('Editor de mensagem não encontrado');
                return;
            }

            // Cursor no início (antes da assinatura)
            editor.focus();
            const selecao = window.getSelection();
            const intervalo = document.createRange();
            intervalo.setStart(editor.firstChild || editor, 0);
            intervalo.collapse(true);
            selecao.removeAllRanges();
            selecao.addRange(intervalo);
            await esperar(100);

            // "Bom dia, Alice:" ou, sem nome, "Bom dia:"
            const textoSaudacao = escaparHTML(obterSaudacao());
            const saudacao = nome ? `${textoSaudacao}, ${escaparHTML(nome)}:` : `${textoSaudacao}:`;

            // Frase da vez (lida de novo, caso outra aba tenha usado uma frase há pouco)
            estado.proximaFrase = await C.lerProximaFrase();
            const { frase, indice, total } = fraseDaVez();
            const mensagem = `<span style="color: rgb(7, 55, 99); font-family: Arial, sans-serif; font-size: 14px;">${saudacao}<br><br>${fraseEmHTML(frase)}<br><br></span>`;

            try {
                document.execCommand('insertHTML', false, mensagem);
            } catch (erro) {
                console.log('Saudador: insertHTML falhou, usando alternativa', erro);
                editor.innerHTML = mensagem + (editor.innerHTML || '');
            }

            await avancarFrase(indice, total);
            atualizarBotao();

            // Cursor no fim da saudação
            const caminhante = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, null, false);
            const primeiroTexto = caminhante.nextNode();
            if (primeiroTexto) {
                intervalo.setStart(primeiroTexto, primeiroTexto.length);
                intervalo.collapse(true);
                selecao.removeAllRanges();
                selecao.addRange(intervalo);
            }
        } catch (erro) {
            console.error('Saudador: erro ao preencher a resposta:', erro);
            alert('Erro: ' + erro.message);
        }
    }

    // =====================================================================
    // === INICIALIZAÇÃO ===
    // =====================================================================
    window.__saudador = {
        versao: C.VERSAO,
        responder,
        desligar,
        // acesso para testes e depuração
        _interno: {
            detectarNome, resolverNome, extrairPrimeiroNome, nomePelaAssinatura,
            obterRemetente, abrirEditorDeNome, adicionarBotao, temTermoIgnorado,
            obterSaudacao, fraseDaVez, casarDespedida, estado
        }
    };

    Promise.all([C.lerListaIgnorar(), C.lerSaudacoes(), C.lerFrases(), C.lerProximaFrase(), C.lerDespedidas()])
        .then(([termos, saudacoes, frases, proxima, despedidas]) => {
            if (!estado.ativo) return;
            estado.termos = new Set(termos);
            estado.saudacoes = saudacoes;
            estado.frases = frases;
            estado.proximaFrase = proxima;
            definirDespedidas(despedidas);
            iniciarObservador();
            console.log(`Saudador para Gmail ${C.VERSAO} ativo`);
        });
})();
