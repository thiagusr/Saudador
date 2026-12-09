/*
 * Saudador para Gmail
 * Copyright (C) 2026 Thiago Rodrigues (thiagusr)
 *
 * Este programa é software livre: você pode redistribuí-lo e/ou modificá-lo
 * sob os termos da Licença Pública Geral GNU (GNU GPL), versão 3.
 * Veja o arquivo LICENSE ou <https://www.gnu.org/licenses/gpl-3.0.html>.
 *
 * popup.js — janela do ícone: responder na aba atual, saudações por horário,
 * frases da resposta, palavras de despedida da assinatura, lista de ignorados,
 * importar/exportar saudador.xml e Sobre.
 */
(() => {
    const C = self.SaudadorComum;
    const $ = id => document.getElementById(id);

    // Estado da janela
    let saudacoes = [];      // períodos em edição
    let saudacoesSalvas = '';// cópia em texto do que está salvo, para saber se mudou
    let frases = [];         // frases em edição
    let frasesSalvas = '';
    let proximaFrase = 0;
    let importacao = null;   // conteúdo lido do arquivo, aguardando a escolha

    // ------------------------------------------------------------------
    // Utilitários
    // ------------------------------------------------------------------
    function status(el, texto, tipo = 'ok') {
        el.textContent = texto;
        el.className = 'status ' + (texto ? tipo : '');
    }

    // plural(1, 'frase', 'frases') -> "1 frase"; plural(3, ...) -> "3 frases"
    function plural(n, singular, pluralTexto) {
        return `${n} ${n === 1 ? singular : pluralTexto}`;
    }

    function criar(tag, props = {}, filhos = []) {
        const el = document.createElement(tag);
        Object.assign(el, props);
        for (const f of [].concat(filhos)) el.append(f);
        return el;
    }

    // Botão que pede um segundo clique para confirmar (sem janelas de confirmação)
    function confirmarComSegundoClique(botao, textoConfirmar, acao) {
        const original = botao.textContent;
        let armado = false;
        let timer = null;
        const desarmar = () => {
            armado = false;
            botao.textContent = original;
            botao.classList.remove('confirmar');
        };
        botao.addEventListener('click', async () => {
            if (!armado) {
                armado = true;
                botao.textContent = textoConfirmar;
                botao.classList.add('confirmar');
                timer = setTimeout(desarmar, 4000);
                return;
            }
            clearTimeout(timer);
            desarmar();
            await acao();
        });
    }

    // ------------------------------------------------------------------
    // Abas
    // ------------------------------------------------------------------
    document.querySelectorAll('.aba').forEach(aba => {
        aba.addEventListener('click', () => {
            document.querySelectorAll('.aba').forEach(a => a.classList.toggle('ativa', a === aba));
            document.querySelectorAll('.painel').forEach(p =>
                p.classList.toggle('ativo', p.id === aba.dataset.painel));
            // campos que estavam ocultos só têm altura depois de aparecer
            document.querySelectorAll('#listaFrases textarea').forEach(t => {
                t.style.height = 'auto';
                if (t.scrollHeight) t.style.height = (t.scrollHeight + 2) + 'px';
            });
        });
    });

    // ------------------------------------------------------------------
    // Responder na aba atual
    // ------------------------------------------------------------------
    async function abaDoGmail() {
        try {
            const [aba] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (aba && aba.url && aba.url.startsWith('https://mail.google.com/')) return aba;
        } catch (e) { /* sem aba */ }
        return null;
    }

    async function prepararResponder() {
        const aba = await abaDoGmail();
        const botao = $('btnResponder');
        if (!aba) {
            botao.disabled = true;
            $('statusResponder').textContent = 'Abra uma mensagem no Gmail para usar este botão.';
            return;
        }
        botao.disabled = false;
        $('statusResponder').textContent = 'Faz o mesmo que o botão no final da mensagem aberta.';

        botao.addEventListener('click', async () => {
            const chamar = () => chrome.scripting.executeScript({
                target: { tabId: aba.id },
                func: () => {
                    if (window.__saudador) { window.__saudador.responder(); return true; }
                    return false;
                }
            });
            try {
                let [r] = await chamar();
                if (!r || !r.result) {
                    // A aba ainda não tem a extensão (ex.: aberta antes da instalação)
                    await chrome.scripting.executeScript({
                        target: { tabId: aba.id },
                        files: ['padroes.js', 'content.js']
                    });
                    await new Promise(res => setTimeout(res, 800));
                    [r] = await chamar();
                }
                if (r && r.result) {
                    window.close();
                } else {
                    $('statusResponder').textContent = 'Não consegui acessar o Gmail. Recarregue a página (F5) e tente de novo.';
                }
            } catch (erro) {
                $('statusResponder').textContent = 'Erro: ' + erro.message;
            }
        });
    }

    // ------------------------------------------------------------------
    // Saudações por horário
    // ------------------------------------------------------------------
    function desenharSaudacoes() {
        const caixa = $('listaSaudacoes');
        caixa.textContent = '';

        saudacoes.forEach((p, i) => {
            const texto = criar('input', {
                type: 'text', value: p.texto, maxLength: C.LIMITE_TEXTO_SAUDACAO, placeholder: 'Ex.: Bom dia'
            });
            const inicio = campoHora(p.inicio, 'Início (HH:MM)');
            const fim = campoHora(p.fim, 'Fim (HH:MM)');
            const excluir = criar('button', {
                className: 'btn-icone excluir', type: 'button', textContent: '✕',
                title: 'Excluir esta saudação', disabled: saudacoes.length === 1
            });

            texto.addEventListener('input', () => { p.texto = texto.value; verificarSaudacoes(); });
            inicio.addEventListener('input', () => { p.inicio = inicio.value; verificarSaudacoes(); });
            fim.addEventListener('input', () => { p.fim = fim.value; verificarSaudacoes(); });
            excluir.addEventListener('click', () => {
                saudacoes.splice(i, 1);
                desenharSaudacoes();
            });

            caixa.appendChild(criar('div', { className: 'grade-saudacao' }, [texto, inicio, fim, excluir]));
        });
        verificarSaudacoes();
    }

    // Campo de horário HH:MM (texto, igual em qualquer idioma do Chrome).
    // Digitando "0600" vira "06:00".
    function campoHora(valor, titulo) {
        const campo = criar('input', {
            type: 'text', value: valor, maxLength: 5, placeholder: '00:00', title: titulo,
            inputMode: 'numeric', className: 'hora'
        });
        campo.addEventListener('input', () => {
            const digitos = campo.value.replace(/\D/g, '').slice(0, 4);
            campo.value = digitos.length > 2 ? `${digitos.slice(0, 2)}:${digitos.slice(2)}` : digitos;
        });
        return campo;
    }

    function verificarSaudacoes() {
        const limpa = C.limparSaudacoes(saudacoes);
        const v = C.validarSaudacoes(limpa);
        const mudou = JSON.stringify(limpa) !== saudacoesSalvas;

        // Destaca campos vazios ou inválidos
        $('listaSaudacoes').querySelectorAll('.grade-saudacao').forEach((linha, i) => {
            const [texto, inicio, fim] = linha.querySelectorAll('input');
            const p = limpa[i];
            texto.classList.toggle('invalido', !p.texto);
            inicio.classList.toggle('invalido', !C.horaValida(p.inicio));
            fim.classList.toggle('invalido', !C.horaValida(p.fim));
        });

        if (v.ok) {
            status($('validacaoSaudacoes'),
                mudou ? '✔ O dia inteiro está coberto. Clique em Salvar para aplicar.' : '✔ O dia inteiro está coberto.', 'ok');
        } else {
            status($('validacaoSaudacoes'), '⚠ ' + v.erros.join(' '), 'erro');
        }
        $('btnSalvarSaudacoes').disabled = !(v.ok && mudou);

        // Prévia com o horário de agora
        const agora = new Date();
        const hora = agora.toTimeString().slice(0, 5);
        const usar = v.ok ? limpa : JSON.parse(saudacoesSalvas || '[]');
        $('previaSaudacao').textContent =
            `Agora (${hora}) a resposta começaria com: “${C.saudacaoDoHorario(usar, agora)}, Alice:”`;
    }

    $('btnAddSaudacao').addEventListener('click', () => {
        saudacoes.push({ texto: '', inicio: '', fim: '' });
        desenharSaudacoes();
        const inputs = $('listaSaudacoes').querySelectorAll('.grade-saudacao input[type=text]');
        inputs[inputs.length - 1].focus();
    });

    $('btnSalvarSaudacoes').addEventListener('click', async () => {
        try {
            const salvas = await C.salvarSaudacoes(saudacoes);
            saudacoes = salvas.map(p => ({ ...p }));
            saudacoesSalvas = JSON.stringify(salvas);
            desenharSaudacoes();
            status($('statusSaudacoes'), 'Saudações salvas.', 'ok');
        } catch (erro) {
            status($('statusSaudacoes'), erro.message, 'erro');
        }
    });

    confirmarComSegundoClique($('btnRestaurarSaudacoes'), 'Clique de novo para confirmar', async () => {
        saudacoes = C.SAUDACOES_PADRAO.map(p => ({ ...p }));
        desenharSaudacoes();
        status($('statusSaudacoes'), 'Padrão carregado. Clique em Salvar para aplicar.', 'ok');
    });

    async function carregarSaudacoes() {
        const salvas = await C.lerSaudacoes();
        saudacoes = salvas.map(p => ({ ...p }));
        saudacoesSalvas = JSON.stringify(C.limparSaudacoes(salvas));
        desenharSaudacoes();
    }

    // ------------------------------------------------------------------
    // Frases da resposta
    // ------------------------------------------------------------------
    function indiceProximo() {
        const salvas = JSON.parse(frasesSalvas || '[]');
        return salvas.length ? proximaFrase % salvas.length : 0;
    }

    // O campo cresce para mostrar a frase inteira
    function ajustarAltura(campo) {
        campo.style.height = 'auto';
        if (campo.scrollHeight) campo.style.height = (campo.scrollHeight + 2) + 'px';
    }

    function desenharFrases() {
        const caixa = $('listaFrases');
        caixa.textContent = '';
        const mudou = JSON.stringify(C.limparFrases(frases)) !== frasesSalvas;
        const proxima = mudou ? -1 : indiceProximo();

        frases.forEach((frase, i) => {
            const numero = criar('div', { className: 'numero', textContent: `${i + 1}` });
            const texto = criar('textarea', {
                value: frase, maxLength: C.LIMITE_TEXTO_FRASE, rows: Math.max(1, frase.split('\n').length),
                placeholder: 'Escreva a frase (Enter = nova linha)'
            });
            const subir = criar('button', { className: 'btn-icone', type: 'button', textContent: '↑', title: 'Subir', disabled: i === 0 });
            const descer = criar('button', { className: 'btn-icone', type: 'button', textContent: '↓', title: 'Descer', disabled: i === frases.length - 1 });
            const excluir = criar('button', {
                className: 'btn-icone excluir', type: 'button', textContent: '✕',
                title: 'Excluir esta frase', disabled: frases.length === 1
            });

            texto.addEventListener('input', () => { frases[i] = texto.value; ajustarAltura(texto); verificarFrases(); });
            subir.addEventListener('click', () => { [frases[i - 1], frases[i]] = [frases[i], frases[i - 1]]; desenharFrases(); });
            descer.addEventListener('click', () => { [frases[i + 1], frases[i]] = [frases[i], frases[i + 1]]; desenharFrases(); });
            excluir.addEventListener('click', () => { frases.splice(i, 1); desenharFrases(); });

            const filhos = [numero, texto, criar('div', { className: 'controles' }, [subir, descer, excluir])];
            if (i === proxima && frases.length > 1) {
                filhos.push(criar('div', { className: 'marca', textContent: '▶ próxima a ser usada' }));
            }
            caixa.appendChild(criar('div', { className: 'frase' + (i === proxima && frases.length > 1 ? ' proxima' : '') }, filhos));
            ajustarAltura(texto);
        });
        verificarFrases();
    }

    function verificarFrases() {
        const limpa = C.limparFrases(frases);
        const mudou = JSON.stringify(limpa) !== frasesSalvas;
        $('btnSalvarFrases').disabled = !(mudou && limpa.length);

        const salvas = JSON.parse(frasesSalvas || '[]');
        if (mudou) {
            $('infoProxima').textContent = limpa.length
                ? 'Há alterações não salvas.'
                : 'Escreva pelo menos uma frase.';
            $('infoProxima').className = 'aviso-mudanca';
        } else {
            $('infoProxima').className = '';
            $('infoProxima').textContent = salvas.length > 1
                ? `A próxima resposta usará a frase ${indiceProximo() + 1} de ${salvas.length}.`
                : 'Com uma só frase, todas as respostas usam a mesma.';
        }
        $('btnRecomecar').hidden = mudou || salvas.length < 2;
    }

    $('btnAddFrase').addEventListener('click', () => {
        frases.push('');
        desenharFrases();
        const campos = $('listaFrases').querySelectorAll('textarea');
        campos[campos.length - 1].focus();
    });

    $('btnSalvarFrases').addEventListener('click', async () => {
        try {
            const salvas = await C.salvarFrases(frases);
            frases = salvas.slice();
            frasesSalvas = JSON.stringify(salvas);
            if (proximaFrase >= salvas.length) {
                proximaFrase = 0;
                await C.definirProximaFrase(0);
            }
            desenharFrases();
            status($('statusFrases'), 'Frases salvas.', 'ok');
        } catch (erro) {
            status($('statusFrases'), erro.message, 'erro');
        }
    });

    confirmarComSegundoClique($('btnRestaurarFrases'), 'Clique de novo para confirmar', async () => {
        frases = C.FRASES_PADRAO.slice();
        desenharFrases();
        status($('statusFrases'), 'Padrão carregado. Clique em Salvar para aplicar.', 'ok');
    });

    $('btnRecomecar').addEventListener('click', async () => {
        proximaFrase = 0;
        await C.definirProximaFrase(0);
        desenharFrases();
        status($('statusFrases'), 'A próxima resposta volta a usar a 1ª frase.', 'ok');
    });

    async function carregarFrases() {
        const salvas = await C.lerFrases();
        frases = salvas.slice();
        frasesSalvas = JSON.stringify(salvas);
        proximaFrase = await C.lerProximaFrase();
        desenharFrases();
    }

    // ------------------------------------------------------------------
    // Editor de lista de palavras (usado em "Assinatura" e "Ignorados")
    // Procurar, incluir, editar (✎), excluir (✕) e restaurar o padrão.
    // ------------------------------------------------------------------
    function editorDeLista(cfg) {
        // cfg: { id, ler, salvar, normalizar, padrao, singular, pluralTexto }
        const el = nome => $(`${nome}${cfg.id}`);
        let itens = [];
        let emEdicao = null; // item sendo editado

        function desenhar() {
            const filtro = cfg.normalizar($(`campo${cfg.id}`).value);
            const ul = el('lista');
            ul.textContent = '';

            const visiveis = filtro ? itens.filter(t => t.includes(filtro)) : itens;
            for (const item of visiveis) {
                const li = criar('li');
                if (item === emEdicao) {
                    const campo = criar('input', { type: 'text', value: item, maxLength: 40, className: 'edicao' });
                    const confirmar = async () => {
                        if (emEdicao !== item) return;
                        emEdicao = null;
                        await renomear(item, campo.value);
                    };
                    campo.addEventListener('keydown', e => {
                        if (e.key === 'Enter') { e.preventDefault(); confirmar(); }
                        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); emEdicao = null; desenhar(); }
                    });
                    campo.addEventListener('blur', confirmar);
                    li.append(campo);
                    ul.appendChild(li);
                    setTimeout(() => { campo.focus(); campo.select(); }, 0);
                    continue;
                }
                const editar = criar('button', { className: 'acao', textContent: '✎', title: `Editar “${item}”` });
                editar.addEventListener('click', () => { emEdicao = item; desenhar(); });
                const excluir = criar('button', { className: 'acao excluir', textContent: '✕', title: `Excluir “${item}”` });
                excluir.addEventListener('click', () => salvar(itens.filter(t => t !== item), `“${item}” foi excluído.`));
                li.append(criar('span', { textContent: item }), criar('span', { className: 'acoes-item' }, [editar, excluir]));
                ul.appendChild(li);
            }
            if (!visiveis.length) {
                ul.appendChild(criar('li', {
                    className: 'vazia',
                    textContent: filtro ? `“${filtro}” não está na lista — clique em Adicionar` : 'A lista está vazia'
                }));
            }
            el('contagem').textContent = filtro
                ? `${visiveis.length} de ${plural(itens.length, cfg.singular, cfg.pluralTexto)}`
                : plural(itens.length, cfg.singular, cfg.pluralTexto);
        }

        async function salvar(novaLista, mensagem) {
            try {
                itens = await cfg.salvar(novaLista);
                desenhar();
                if (mensagem) status(el('status'), mensagem, 'ok');
                return true;
            } catch (erro) {
                status(el('status'), erro.message, 'erro');
                return false;
            }
        }

        async function renomear(antigo, texto) {
            const novo = cfg.normalizar(texto);
            if (!novo || novo === antigo) { desenhar(); return; }
            if (itens.includes(novo)) {
                status(el('status'), `“${novo}” já está na lista.`, 'erro');
                desenhar();
                return;
            }
            await salvar(itens.filter(t => t !== antigo).concat(novo), `“${antigo}” virou “${novo}”.`);
        }

        $(`form${cfg.id}`).addEventListener('submit', async e => {
            e.preventDefault();
            const campo = $(`campo${cfg.id}`);
            const item = cfg.normalizar(campo.value);
            if (!item) return;
            if (itens.includes(item)) {
                status(el('status'), `“${item}” já está na lista.`, 'ok');
                return;
            }
            if (await salvar(itens.concat(item), `“${item}” foi adicionado.`)) {
                campo.value = '';
                desenhar();
            }
        });

        $(`campo${cfg.id}`).addEventListener('input', () => {
            status(el('status'), '');
            desenhar();
        });

        confirmarComSegundoClique(el('restaurar'), 'Clique de novo para confirmar', async () => {
            await salvar(cfg.padrao.slice(), 'Lista padrão restaurada.');
        });

        return {
            async carregar() { itens = await cfg.ler(); desenhar(); },
            itens: () => itens.slice(),
            salvar
        };
    }

    const ignorados = editorDeLista({
        id: 'Ignorados', ler: C.lerListaIgnorar, salvar: C.salvarListaIgnorar,
        normalizar: C.normalizarTermo, padrao: C.LISTA_PADRAO, singular: 'termo', pluralTexto: 'termos'
    });

    const despedidas = editorDeLista({
        id: 'Despedidas', ler: C.lerDespedidas, salvar: C.salvarDespedidas,
        normalizar: C.normalizarDespedida, padrao: C.DESPEDIDAS_PADRAO, singular: 'palavra', pluralTexto: 'palavras'
    });

    // ------------------------------------------------------------------
    // Exportar saudador.xml (tudo)
    // ------------------------------------------------------------------
    function escaparXML(texto) {
        return String(texto).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
        }[c]));
    }

    function gerarXML({ saudacoes: s, frases: f, despedidas: d, ignorar: t }) {
        const bloco = (nome, linhas) =>
            `  <${nome}>\n` + linhas.map(l => '    ' + l + '\n').join('') + `  </${nome}>\n`;
        return '<?xml version="1.0" encoding="UTF-8"?>\n' +
            '<!-- Saudador para Gmail: configurações exportadas -->\n' +
            `<saudador versao="${escaparXML(C.VERSAO)}" exportado="${new Date().toISOString()}">\n` +
            bloco('saudacoes', s.map(p =>
                `<saudacao inicio="${escaparXML(p.inicio)}" fim="${escaparXML(p.fim)}">${escaparXML(p.texto)}</saudacao>`)) +
            bloco('frases', f.map(x => `<frase>${escaparXML(x)}</frase>`)) +
            bloco('despedidas', d.map(x => `<despedida>${escaparXML(x)}</despedida>`)) +
            bloco('ignorar', t.map(x => `<termo>${escaparXML(x)}</termo>`)) +
            '</saudador>\n';
    }

    $('btnExportar').addEventListener('click', async () => {
        // Exporta o que está SALVO (não o que está em edição)
        const dados = {
            saudacoes: await C.lerSaudacoes(),
            frases: await C.lerFrases(),
            despedidas: await C.lerDespedidas(),
            ignorar: await C.lerListaIgnorar()
        };
        const blob = new Blob([gerarXML(dados)], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        const a = criar('a', { href: url, download: 'saudador.xml' });
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        status($('statusDados'),
            `saudador.xml gerado: ${plural(dados.saudacoes.length, 'saudação', 'saudações')}, ` +
            `${plural(dados.frases.length, 'frase', 'frases')}, ` +
            `${plural(dados.despedidas.length, 'palavra de despedida', 'palavras de despedida')} e ` +
            `${plural(dados.ignorar.length, 'termo ignorado', 'termos ignorados')} (pasta de Downloads).`, 'ok');
    });

    // ------------------------------------------------------------------
    // Importar saudador.xml
    // ------------------------------------------------------------------
    // Devolve { saudacoes, frases, despedidas, ignorar }; cada parte é null se não estiver no arquivo
    function lerXML(texto) {
        const doc = new DOMParser().parseFromString(texto, 'application/xml');
        if (doc.getElementsByTagName('parsererror').length) {
            throw new Error('O arquivo não é um XML válido.');
        }
        const raiz = doc.documentElement;
        if (!raiz || raiz.nodeName !== 'saudador') {
            throw new Error('Este arquivo não é do Saudador (falta a marca <saudador>).');
        }

        const secao = nome => Array.from(raiz.children).find(el => el.nodeName === nome) || null;
        const itens = (el, nome) => Array.from(el.children).filter(x => x.nodeName === nome);

        const r = { saudacoes: null, saudacoesErro: null, frases: null, despedidas: null, ignorar: null };

        const sS = secao('saudacoes');
        if (sS) {
            r.saudacoes = C.limparSaudacoes(itens(sS, 'saudacao').map(el => ({
                texto: el.textContent, inicio: el.getAttribute('inicio'), fim: el.getAttribute('fim')
            })));
            const v = C.validarSaudacoes(r.saudacoes);
            if (!v.ok) r.saudacoesErro = v.erros.join(' ');
        }

        const sF = secao('frases');
        if (sF) r.frases = C.limparFrases(itens(sF, 'frase').map(el => el.textContent));

        const sD = secao('despedidas');
        if (sD) r.despedidas = C.ordenarDespedidas(itens(sD, 'despedida').map(el => el.textContent));

        const sI = secao('ignorar');
        if (sI) r.ignorar = C.ordenarSemRepetir(itens(sI, 'termo').map(el => el.textContent));

        if (!r.saudacoes && !r.frases && !r.despedidas && !r.ignorar) {
            throw new Error('O arquivo não tem saudações, frases, palavras de despedida nem termos ignorados.');
        }
        return r;
    }

    function prepararOpcao(idCaixa, idRotulo, disponivel, rotulo, erro) {
        const caixa = $(idCaixa);
        caixa.disabled = !disponivel || !!erro;
        caixa.checked = disponivel && !erro;
        $(idRotulo).textContent = erro ? `${rotulo} — não será importado: ${erro}` : rotulo;
        caixa.closest('label').hidden = !disponivel;
    }

    $('btnImportar').addEventListener('click', () => {
        $('arquivoImportar').value = '';
        $('arquivoImportar').click();
    });

    $('arquivoImportar').addEventListener('change', async () => {
        const arquivo = $('arquivoImportar').files[0];
        if (!arquivo) return;
        try {
            importacao = lerXML(await arquivo.text());
            const imp = importacao;
            $('resumoImportacao').textContent = `${arquivo.name} — marque o que deseja importar:`;

            prepararOpcao('impSaudacoes', 'lblSaudacoes', !!imp.saudacoes,
                imp.saudacoes ? `Saudações e horários (${imp.saudacoes.map(p => `${p.texto} ${p.inicio}–${p.fim}`).join('; ')})` : '',
                imp.saudacoesErro);

            const novasFrases = imp.frases ? imp.frases.filter(f => !frasesSalvasLista().includes(f)).length : 0;
            prepararOpcao('impFrases', 'lblFrases', !!(imp.frases && imp.frases.length),
                imp.frases ? `Frases: ${imp.frases.length} (${plural(novasFrases, 'nova', 'novas')})` : '');

            const atuaisD = despedidas.itens();
            const novasD = imp.despedidas ? imp.despedidas.filter(t => !atuaisD.includes(t)).length : 0;
            prepararOpcao('impDespedidas', 'lblDespedidas', !!imp.despedidas,
                imp.despedidas ? `Palavras de despedida: ${imp.despedidas.length} (${plural(novasD, 'nova', 'novas')})` : '');

            const atuaisI = ignorados.itens();
            const novosTermos = imp.ignorar ? imp.ignorar.filter(t => !atuaisI.includes(t)).length : 0;
            prepararOpcao('impIgnorar', 'lblIgnorar', !!imp.ignorar,
                imp.ignorar ? `Termos ignorados: ${imp.ignorar.length} (${plural(novosTermos, 'novo', 'novos')})` : '');

            $('escolhaImportacao').hidden = false;
            status($('statusDados'), '');
        } catch (erro) {
            importacao = null;
            $('escolhaImportacao').hidden = true;
            status($('statusDados'), erro.message, 'erro');
        } finally {
            $('arquivoImportar').value = ''; // permite escolher o mesmo arquivo de novo
        }
    });

    function frasesSalvasLista() {
        return JSON.parse(frasesSalvas || '[]');
    }

    function encerrarImportacao() {
        importacao = null;
        $('escolhaImportacao').hidden = true;
    }

    async function aplicarImportacao(modo) {
        if (!importacao) return;
        const feitos = [];
        try {
            if ($('impSaudacoes').checked && importacao.saudacoes) {
                await C.salvarSaudacoes(importacao.saudacoes);
                feitos.push(plural(importacao.saudacoes.length, 'saudação', 'saudações'));
            }
            if ($('impFrases').checked && importacao.frases) {
                const atuais = frasesSalvasLista();
                const novas = modo === 'juntar'
                    ? atuais.concat(importacao.frases.filter(f => !atuais.includes(f)))
                    : importacao.frases;
                await C.salvarFrases(novas);
                if (modo === 'substituir') await C.definirProximaFrase(0);
                feitos.push(plural(novas.length, 'frase', 'frases'));
            }
            if ($('impDespedidas').checked && importacao.despedidas) {
                const novas = modo === 'juntar' ? despedidas.itens().concat(importacao.despedidas) : importacao.despedidas;
                const salvas = await C.salvarDespedidas(novas);
                feitos.push(plural(salvas.length, 'palavra de despedida', 'palavras de despedida'));
            }
            if ($('impIgnorar').checked && importacao.ignorar) {
                const novos = modo === 'juntar' ? ignorados.itens().concat(importacao.ignorar) : importacao.ignorar;
                const salvos = await C.salvarListaIgnorar(novos);
                feitos.push(plural(salvos.length, 'termo ignorado', 'termos ignorados'));
            }
            if (!feitos.length) {
                status($('statusDados'), 'Marque pelo menos uma opção para importar.', 'erro');
                return;
            }
            await Promise.all([carregarSaudacoes(), carregarFrases(), despedidas.carregar(), ignorados.carregar()]);
            encerrarImportacao();
            status($('statusDados'), `Importado. Agora você tem: ${feitos.join(', ')}.`, 'ok');
        } catch (erro) {
            status($('statusDados'), erro.message, 'erro');
        }
    }

    $('btnJuntar').addEventListener('click', () => aplicarImportacao('juntar'));
    confirmarComSegundoClique($('btnSubstituir'), 'Clique de novo para substituir', () => aplicarImportacao('substituir'));
    $('btnCancelarImportacao').addEventListener('click', () => {
        encerrarImportacao();
        status($('statusDados'), 'Importação cancelada.', 'ok');
    });

    $('btnAbrirAba').addEventListener('click', () => chrome.runtime.openOptionsPage());

    // ------------------------------------------------------------------
    // Início
    // ------------------------------------------------------------------
    $('versaoTopo').textContent = `versão ${C.VERSAO}`;
    $('versaoSobre').textContent = C.VERSAO;

    // Mudanças feitas em outro lugar (Gmail, outra janela, outro computador)
    chrome.storage.onChanged.addListener((mudancas, area) => {
        if (area === 'sync' && mudancas[C.CHAVE_IGNORAR]) ignorados.carregar();
        if (area === 'sync' && mudancas[C.CHAVE_DESPEDIDAS]) despedidas.carregar();
        if (area === 'local' && mudancas[C.CHAVE_PROXIMA_FRASE]) {
            C.lerProximaFrase().then(n => { proximaFrase = n; desenharFrases(); });
        }
    });

    ignorados.carregar();
    despedidas.carregar();
    carregarSaudacoes();
    carregarFrases();
    prepararResponder();

    // Exposto para testes
    self.__saudadorPopup = { gerarXML, lerXML };
})();
