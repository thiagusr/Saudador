/*
 * Saudador para Gmail
 * Copyright (C) 2026 Thiago Rodrigues (thiagusr)
 *
 * Este programa é software livre: você pode redistribuí-lo e/ou modificá-lo
 * sob os termos da Licença Pública Geral GNU (GNU GPL), versão 3.
 * Veja o arquivo LICENSE ou <https://www.gnu.org/licenses/gpl-3.0.html>.
 *
 * background.js — o Chrome já coloca o content.js em toda aba nova do Gmail
 * (ver "content_scripts" no manifest.json). Aqui só tratamos as abas do Gmail
 * que já estavam abertas quando a extensão foi instalada ou atualizada.
 */
chrome.runtime.onInstalled.addListener(async () => {
    try {
        const abas = await chrome.tabs.query({ url: 'https://mail.google.com/*' });
        for (const aba of abas) {
            try {
                await chrome.scripting.executeScript({
                    target: { tabId: aba.id },
                    files: ['padroes.js', 'content.js']
                });
            } catch (erro) {
                console.log('Saudador: não foi possível preparar a aba', aba.id, erro);
            }
        }
    } catch (erro) {
        console.log('Saudador: erro ao procurar abas do Gmail:', erro);
    }
});
