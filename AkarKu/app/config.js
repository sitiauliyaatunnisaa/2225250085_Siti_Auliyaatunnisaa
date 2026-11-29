/* Pengaturan asisten KAKA untuk versi GitHub Pages.
 * JANGAN menulis API key di sini. Key diisi di GitHub:
 *   Settings → Secrets and variables → Actions → secret OPENROUTER_API_KEY (dan variable OPENROUTER_MODEL).
 * Saat situs diterbitkan, file ini otomatis diganti berisi key tersebut (lihat .github/workflows/pages.yml). */
window.AKARKU_AI = { provider: 'openrouter', key: '', model: 'nvidia/nemotron-3-ultra-550b-a55b:free' };
