/*
 * Saudador para Gmail
 * Copyright (C) 2026 Thiago Rodrigues (thiagusr)
 *
 * Este programa é software livre: você pode redistribuí-lo e/ou modificá-lo
 * sob os termos da Licença Pública Geral GNU (GNU GPL), versão 3.
 * Veja o arquivo LICENSE ou <https://www.gnu.org/licenses/gpl-3.0.html>.
 *
 * padroes.js — configurações padrão e funções usadas tanto na página do Gmail
 * (content.js) quanto na janela do ícone (popup.js).
 *
 * Tudo fica dentro de uma função e só é "publicado" em self.SaudadorComum,
 * para que o arquivo possa ser carregado mais de uma vez sem erro de declaração.
 */
(() => {
    if (self.SaudadorComum) return;

    const VERSAO = '2.00.1';

    // Chaves no armazenamento do Chrome
    const CHAVE_IGNORAR = 'ignorar';          // sync: termos ignorados
    const CHAVE_SAUDACOES = 'saudacoes';      // sync: períodos de saudação
    const CHAVE_FRASES = 'frases';            // sync: frases da resposta
    const CHAVE_DESPEDIDAS = 'despedidas';    // sync: palavras antes do nome na assinatura
    const CHAVE_PROXIMA_FRASE = 'proximaFrase'; // local: posição da próxima frase

    const LIMITE_BYTES_SYNC = 8000; // o Chrome aceita até 8 KB por item sincronizado
    const LIMITE_TEXTO_SAUDACAO = 30;
    const LIMITE_TEXTO_FRASE = 300;

    // ------------------------------------------------------------------
    // Padrões
    // ------------------------------------------------------------------
    const SAUDACOES_PADRAO = [
        { texto: 'Bom dia', inicio: '00:00', fim: '11:59' },
        { texto: 'Boa tarde', inicio: '12:00', fim: '17:59' },
        { texto: 'Boa noite', inicio: '18:00', fim: '23:59' }
    ];

    const FRASES_PADRAO = [
        'Sua produção foi recebida.',
        'Recebemos sua produção.',
        'Confirmamos o recebimento da sua produção.'
    ];

    // Palavras de despedida que costumam vir logo antes do nome na assinatura.
    // O nome é procurado na mesma linha ("Att, Alice") ou nas linhas seguintes.
    const DESPEDIDAS_PADRAO = [
        '--', 'abraco', 'abracos', 'abs', 'agradecemos', 'agradeco', 'at.te', 'atenciosamente',
        'att', 'atte', 'cordiais saudacoes', 'cordialmente', 'cumprimentos', 'grande abraco',
        'grata', 'gratas', 'grato', 'gratos', 'obrigada', 'obrigadas', 'obrigado', 'obrigados',
        'respeitosamente', 'saudacoes', 'sds', 'sem mais', 'um abraco'
    ];

    // Termos que, se aparecerem no nome, fazem a extensão NÃO usar aquele nome.
    const LISTA_PADRAO = [
        // setores e órgãos
        'administracao', 'administrativo', 'atendimento', 'auditoria', 'caps', 'cnes',
        'contabilidade', 'contato', 'coordenacao', 'departamento', 'direcao', 'diretoria',
        'divisao', 'equipe', 'faturamento', 'financeiro', 'gerencia', 'governo', 'municipio',
        'nucleo', 'prefeitura', 'processamento', 'producao', 'recepcao', 'regulacao',
        'secretaria', 'servico', 'servicos', 'setor', 'sia', 'sistema', 'sms', 'suporte',
        'sus', 'ubs', 'unidade',
        // estabelecimentos de saúde
        'ambulatorio', 'cardiologia', 'casa', 'centro', 'clinica', 'clinicas', 'consultorio',
        'diagnostico', 'diagnosticos', 'farmacia', 'fisioterapia', 'hospital', 'hospitalar',
        'imagem', 'imagens', 'instituto', 'laboratorio', 'laboratorios', 'medica', 'medicina',
        'medicos', 'odontologia', 'oftalmologia', 'oncologia', 'ortopedia', 'policlinica',
        'radiologia', 'saude',
        // tipo de empresa ou entidade
        'associacao', 'comercial', 'cooperativa', 'eireli', 'empresa', 'epp', 'fundacao',
        'grupo', 'inc', 'ltda', 'me', 'rede', 's.a', 's/a', 'sindicato', 'sociedade',
        // remetentes automáticos
        'gmail', 'google', 'mailer-daemon', 'nao-responda', 'naoresponda', 'no-reply',
        'noreply', 'notificacao', 'notificacoes'
    ];

    // ------------------------------------------------------------------
    // Texto
    // ------------------------------------------------------------------
    // Minúsculas e sem acento: "Clínica" -> "clinica"
    function normalizar(texto) {
        return (texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    }

    // Forma guardada de um termo ignorado
    function normalizarTermo(texto) {
        return normalizar(texto)
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/^[.,;:()"'!?\-–—|]+|[.,;:()"'!?\-–—|]+$/g, '')
            .trim()
            .slice(0, 40);
    }

    function ordenarSemRepetir(lista) {
        const unicos = new Set();
        for (const t of lista) {
            const n = normalizarTermo(t);
            if (n) unicos.add(n);
        }
        return Array.from(unicos).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    // Forma guardada de uma despedida: sem acento, minúsculo, espaços simples e sem
    // pontuação no fim ("Att." -> "att"). Traços como "--" são mantidos.
    function normalizarDespedida(texto) {
        const n = normalizar(texto).replace(/\s+/g, ' ').trim();
        const semPontoFinal = n.replace(/[.,;:!?]+$/, '').trim();
        return (semPontoFinal || n).slice(0, 40);
    }

    function ordenarDespedidas(lista) {
        const unicos = new Set();
        for (const t of lista) {
            const n = normalizarDespedida(t);
            if (n) unicos.add(n);
        }
        return Array.from(unicos).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    // Frase limpa: espaços nas pontas removidos, quebras de linha mantidas
    function limparFrase(texto) {
        return (texto || '')
            .replace(/\r\n?/g, '\n')
            .split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim()
            .slice(0, LIMITE_TEXTO_FRASE);
    }

    function limparFrases(lista) {
        return (lista || []).map(limparFrase).filter(Boolean);
    }

    // ------------------------------------------------------------------
    // Horários
    // ------------------------------------------------------------------
    function horaValida(h) {
        return typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
    }

    function paraMinutos(h) {
        const [hh, mm] = h.split(':').map(Number);
        return hh * 60 + mm;
    }

    function paraHora(minutos) {
        return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
    }

    // O período vale para este minuto do dia? (início > fim = passa da meia-noite)
    function periodoCobre(periodo, minuto) {
        const ini = paraMinutos(periodo.inicio);
        const fim = paraMinutos(periodo.fim);
        return ini <= fim ? (minuto >= ini && minuto <= fim) : (minuto >= ini || minuto <= fim);
    }

    function limparSaudacoes(lista) {
        return (lista || []).map(p => ({
            texto: String(p.texto || '').replace(/\s+/g, ' ').trim().slice(0, LIMITE_TEXTO_SAUDACAO),
            inicio: String(p.inicio || '').trim(),
            fim: String(p.fim || '').trim()
        }));
    }

    // Junta minutos seguidos em faixas legíveis: "06:00–06:59, 13:00–13:29"
    function faixas(minutos) {
        const partes = [];
        let ini = null;
        for (let m = 0; m <= 1440; m++) {
            const dentro = m < 1440 && minutos.includes(m);
            if (dentro && ini === null) ini = m;
            if (!dentro && ini !== null) {
                partes.push(`${paraHora(ini)}–${paraHora(m - 1)}`);
                ini = null;
            }
        }
        return partes.join(', ');
    }

    // Confere se os períodos cobrem o dia inteiro, sem sobra e sem sobreposição
    function validarSaudacoes(lista) {
        const erros = [];
        if (!lista.length) erros.push('Inclua pelo menos uma saudação.');

        lista.forEach((p, i) => {
            const n = i + 1;
            if (!p.texto) erros.push(`Saudação ${n}: escreva o texto.`);
            if (!horaValida(p.inicio)) erros.push(`Saudação ${n}: horário de início inválido.`);
            if (!horaValida(p.fim)) erros.push(`Saudação ${n}: horário de fim inválido.`);
        });
        if (erros.length) return { ok: false, erros };

        const contagem = new Array(1440).fill(0);
        for (const p of lista) {
            for (let m = 0; m < 1440; m++) if (periodoCobre(p, m)) contagem[m]++;
        }
        const semSaudacao = [], repetidos = [];
        contagem.forEach((c, m) => {
            if (c === 0) semSaudacao.push(m);
            if (c > 1) repetidos.push(m);
        });
        if (semSaudacao.length) erros.push(`Sem saudação em: ${faixas(semSaudacao)}.`);
        if (repetidos.length) erros.push(`Mais de uma saudação em: ${faixas(repetidos)}.`);
        return { ok: erros.length === 0, erros };
    }

    // Texto da saudação para um horário (padrão: agora)
    function saudacaoDoHorario(lista, data = new Date()) {
        const minuto = data.getHours() * 60 + data.getMinutes();
        const periodo = (lista || []).find(p => horaValida(p.inicio) && horaValida(p.fim) && periodoCobre(p, minuto));
        return periodo ? periodo.texto : 'Olá';
    }

    // ------------------------------------------------------------------
    // Armazenamento
    // ------------------------------------------------------------------
    async function salvarSync(chave, valor) {
        const tamanho = new TextEncoder().encode(JSON.stringify({ [chave]: valor })).length;
        if (tamanho > LIMITE_BYTES_SYNC) {
            throw new Error('O conteúdo ficou grande demais para o Chrome sincronizar (limite de 8 KB). Reduza a lista.');
        }
        await chrome.storage.sync.set({ [chave]: valor });
        return valor;
    }

    async function lerSync(chave) {
        try {
            const r = await chrome.storage.sync.get(chave);
            return r[chave];
        } catch (erro) {
            console.warn(`Saudador: não foi possível ler "${chave}":`, erro);
            return undefined;
        }
    }

    // Ignorados
    async function lerListaIgnorar() {
        const v = await lerSync(CHAVE_IGNORAR);
        return ordenarSemRepetir(Array.isArray(v) ? v : LISTA_PADRAO);
    }

    async function salvarListaIgnorar(lista) {
        return salvarSync(CHAVE_IGNORAR, ordenarSemRepetir(lista));
    }

    async function adicionarTermoIgnorar(termo) {
        const n = normalizarTermo(termo);
        if (!n) return null;
        const lista = await lerListaIgnorar();
        if (!lista.includes(n)) await salvarListaIgnorar(lista.concat(n));
        return n;
    }

    // Saudações
    async function lerSaudacoes() {
        const v = await lerSync(CHAVE_SAUDACOES);
        if (Array.isArray(v)) {
            const limpa = limparSaudacoes(v);
            if (validarSaudacoes(limpa).ok) return limpa;
        }
        return SAUDACOES_PADRAO.map(p => ({ ...p }));
    }

    async function salvarSaudacoes(lista) {
        const limpa = limparSaudacoes(lista);
        const v = validarSaudacoes(limpa);
        if (!v.ok) throw new Error(v.erros.join(' '));
        return salvarSync(CHAVE_SAUDACOES, limpa);
    }

    // Frases
    async function lerFrases() {
        const v = await lerSync(CHAVE_FRASES);
        const limpa = Array.isArray(v) ? limparFrases(v) : [];
        return limpa.length ? limpa : FRASES_PADRAO.slice();
    }

    async function salvarFrases(lista) {
        const limpa = limparFrases(lista);
        if (!limpa.length) throw new Error('Inclua pelo menos uma frase.');
        return salvarSync(CHAVE_FRASES, limpa);
    }

    // Despedidas
    async function lerDespedidas() {
        const v = await lerSync(CHAVE_DESPEDIDAS);
        return ordenarDespedidas(Array.isArray(v) ? v : DESPEDIDAS_PADRAO);
    }

    async function salvarDespedidas(lista) {
        return salvarSync(CHAVE_DESPEDIDAS, ordenarDespedidas(lista));
    }

    // Posição da próxima frase (guardada só neste computador)
    async function lerProximaFrase() {
        try {
            const r = await chrome.storage.local.get(CHAVE_PROXIMA_FRASE);
            const n = Number(r[CHAVE_PROXIMA_FRASE]);
            return Number.isInteger(n) && n >= 0 ? n : 0;
        } catch (e) {
            return 0;
        }
    }

    async function definirProximaFrase(indice) {
        try {
            await chrome.storage.local.set({ [CHAVE_PROXIMA_FRASE]: indice });
        } catch (e) {
            console.warn('Saudador: não foi possível guardar a próxima frase:', e);
        }
    }

    self.SaudadorComum = Object.freeze({
        VERSAO,
        CHAVE_IGNORAR, CHAVE_SAUDACOES, CHAVE_FRASES, CHAVE_DESPEDIDAS, CHAVE_PROXIMA_FRASE,
        LIMITE_TEXTO_SAUDACAO, LIMITE_TEXTO_FRASE,
        LISTA_PADRAO: Object.freeze(LISTA_PADRAO.slice()),
        SAUDACOES_PADRAO: Object.freeze(SAUDACOES_PADRAO.map(p => Object.freeze({ ...p }))),
        FRASES_PADRAO: Object.freeze(FRASES_PADRAO.slice()),
        DESPEDIDAS_PADRAO: Object.freeze(DESPEDIDAS_PADRAO.slice()),
        normalizar, normalizarTermo, ordenarSemRepetir, normalizarDespedida, ordenarDespedidas,
        limparFrase, limparFrases, limparSaudacoes,
        horaValida, validarSaudacoes, saudacaoDoHorario,
        lerListaIgnorar, salvarListaIgnorar, adicionarTermoIgnorar,
        lerSaudacoes, salvarSaudacoes,
        lerFrases, salvarFrases,
        lerDespedidas, salvarDespedidas,
        lerProximaFrase, definirProximaFrase
    });
})();
