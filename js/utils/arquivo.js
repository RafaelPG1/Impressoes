// ============================================================================
// arquivo.js — entregar um arquivo (PDF, imagem) ao usuário
// No navegador, os botões usam download normal. No app Android (Capacitor) o WebView não baixa nem abre
// arquivos gerados na hora (blob:), então gravamos no cache do app e abrimos a folha de compartilhar do Android.
// ============================================================================

/** true dentro do app Android (APK), false no navegador. */
export const noApp = () => !!(window.Capacitor?.isNativePlatform?.());

function blobParaBase64(blob) {
    return new Promise((ok, falha) => {
        const leitor = new FileReader();
        leitor.onerror = () => falha(leitor.error);
        leitor.onload = () => ok(String(leitor.result).split(',')[1] || '');
        leitor.readAsDataURL(blob);
    });
}

/** Grava `blob` no cache do app e abre "Abrir com / Compartilhar". Cancelar a folha não é erro. */
export async function entregarArquivo(blob, nome) {
    const { Filesystem, Share } = window.Capacitor?.Plugins || {};
    if (!blob) throw new Error('arquivo vazio');
    if (!Filesystem || !Share) throw new Error('recurso de compartilhar indisponível neste app');
    const limpo = String(nome || 'arquivo').replace(/[^\w.\- ]+/g, '_');
    const gravado = await Filesystem.writeFile({ path: limpo, data: await blobParaBase64(blob), directory: 'CACHE' });
    try {
        await Share.share({ title: limpo, url: gravado.uri, dialogTitle: 'Abrir ou compartilhar' });
    } catch (err) {
        if (!/cancel/i.test(String(err?.message || err))) throw err;
    }
}
