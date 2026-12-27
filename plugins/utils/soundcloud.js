// .play ka backup: YouTube server ko block kare to gaana SoundCloud se
const { ytdlpJson, ytdlpToBuffer } = require('./ytdlp');

const EXTRA = /remix|slowed|reverb|lofi|lo-fi|cover|karaoke|instrumental|mashup|ringtone|dj\b|8d/i;
// vowels hata kar match, taake "krna" aur "karna" ek hi lagein
const words = (s) => String(s).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
    .map(w => w[0] + w.slice(1).replace(/[aeiou]/g, ''));

// Sab se milta julta, poora (30s preview nahi) gaana pehle
function rank(tracks, query) {
    const want = words(query);
    const score = (t) => {
        const have = new Set(words(t.title));
        const match = want.filter(w => have.has(w)).length / (want.length || 1);
        return match - (EXTRA.test(t.title) && !EXTRA.test(query) ? 0.5 : 0);
    };
    return tracks
        .filter(t => t.duration > 60 && t.duration <= 1200)
        .sort((a, b) => score(b) - score(a));
}

async function downloadSoundcloud(query) {
    const tracks = await ytdlpJson(['--flat-playlist', `scsearch10:${query}`], 90000);
    for (const t of rank(tracks, query).slice(0, 5)) {
        try {
            const r = await ytdlpToBuffer(t.webpage_url || t.url, 'audio');
            return { buffer: r.buffer, title: t.title, source: 'soundcloud' };
        } catch (e) {
            console.error('[soundcloud] track failed:', e.message);
        }
    }
    throw new Error('Ye gaana nahi mila, naam thora alag likh kar try karein.');
}

module.exports = { downloadSoundcloud, rank };
