// api.princetechn.com ki free key ("prince") ki daily limit khatam rehti hai.
// Jab wo request fail ho, yahan se muft (bina key) API ka jawab usi shakal me milta hai.
const axios = require('axios');

// Ye messages bot ke andar hi hain: koi API ya limit nahi
const FUN = {
    "advice": [
        "Sabar karo, har mushkil ke sath aasani hai.",
        "Gusse mein faisla mat karo, pehle thora ruk jao.",
        "Jo aaj kar sakte ho, kal par mat chhoro.",
        "Apni kamyabi ka shor mat machao, kaam ko bolne do."
    ],
    "quotes": [
        "Mehnat itni khamoshi se karo ke kamyabi shor macha de.",
        "Girna haar nahi, uthne se inkar karna haar hai.",
        "Waqt sab ka aata hai, bas intezar aur mehnat jari rakho."
    ],
    "motivation": [
        "Aaj ki mehnat kal ki pehchan banegi.",
        "Ruko mat, manzil unhi ko milti hai jo chalte rehte hain.",
        "Mushkil raste aksar khoobsurat manzil tak le jate hain."
    ],
    "shayari": [
        "Khudi ko kar buland itna ke har taqdeer se pehle\nKhuda bande se khud pooche bata teri raza kya hai. (Iqbal)",
        "Sitaron se aage jahan aur bhi hain\nAbhi ishq ke imtihan aur bhi hain. (Iqbal)",
        "Dil-e-nadan tujhe hua kya hai\nAakhir is dard ki dawa kya hai. (Ghalib)"
    ],
    "flirt": [
        "Tumhara number hai? Mera dil raasta bhool gaya hai.",
        "Tum chai ho kya? Din tumhare baghair shuru nahi hota.",
        "Tumhari smile dekh kar Wi-Fi ke signal bhi full ho jate hain."
    ],
    "lovequotes": [
        "Mohabbat lafzon se nahi, khayal rakhne se sabit hoti hai.",
        "Sache rishte waqt mangte hain, daulat nahi.",
        "Jahan izzat ho wahin mohabbat tikti hai."
    ],
    "heartbreak": [
        "Kuch log yaad ban kar reh jate hain, saath nahi.",
        "Toota dil bhi waqt ke sath phir dhadakna seekh leta hai.",
        "Gila unse nahi, apni umeedon se hai."
    ],
    "goodnight": [
        "Shab bakhair, meethe khwab dekho.",
        "Aaj ki thakan bhool jao, kal naya din hai. Good night.",
        "Allah aap ko sukoon ki neend de. Shab bakhair."
    ],
    "gratitude": [
        "Jo mila hai us par shukar karo, aur milega. Alhamdulillah.",
        "Aap ke saath ke liye dil se shukriya."
    ],
    "thankyou": [
        "Bohat shukriya, aap ki meharbani.",
        "Dil se thank you, aap ne din bana diya."
    ],
    "christmas": [
        "Merry Christmas! Aap ka din khushiyon se bhara ho."
    ],
    "halloween": [
        "Happy Halloween! Aaj thora darna banta hai."
    ],
    "newyear": [
        "Naya saal mubarak! Har din khushi aur kamyabi laye.",
        "Happy New Year! Purani fikrein chhoro, nayi umeedein rakho."
    ],
    "valentines": [
        "Happy Valentine's Day! Jo dil ke qareeb hain unhe aaj bata do."
    ],
    "boyfriendsday": [
        "Happy Boyfriend's Day! Hamesha muskurate raho."
    ],
    "girlfriendsday": [
        "Happy Girlfriend's Day! Tum ho to sab acha lagta hai."
    ],
    "mothersday": [
        "Maa ki dua sab se bari daulat hai. Happy Mother's Day!"
    ],
    "fathersday": [
        "Baap ka saya Allah ki barri naimat hai. Happy Father's Day!"
    ]
};

const UA = { 'User-Agent': 'MafiaMD-Bot/2.0 (WhatsApp bot)' };
const get = (url, params) => axios.get(url, { params, timeout: 30000, headers: UA }).then(r => r.data);
const askAI = async (q) => String(await get(`https://text.pollinations.ai/${encodeURIComponent(q)}`)).trim();

async function fallback(path, p) {
    if (path === '/api/ai/ai') return { result: await askAI(p.q) };
    if (path.startsWith('/api/fun/')) {
        const list = FUN[path.slice(9)];
        return list ? { result: list[Math.floor(Math.random() * list.length)] } : null;
    }
    if (path === '/api/tools/tinyurl') return { result: await get('https://is.gd/create.php', { format: 'simple', url: p.url }) };
    if (path === '/api/tools/define') {
        return { results: (await get('https://api.urbandictionary.com/v0/define', { term: p.term })).list.slice(0, 3) };
    }
    if (path === '/api/search/wikimedia') {
        const w = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(p.title)}`);
        return { results: { ...w, lastModified: w.timestamp, pageUrl: w.content_urls?.desktop?.page } };
    }
    return null;
}

let installed = false;
function install() {
    if (installed) return;
    installed = true;
    axios.interceptors.response.use(undefined, async (error) => {
        const cfg = error.config || {};
        let url;
        try { url = new URL(cfg.url); } catch (e) { throw error; }
        if (url.hostname !== 'api.princetechn.com') throw error;
        const data = await fallback(url.pathname, { ...Object.fromEntries(url.searchParams), ...cfg.params }).catch(() => null);
        if (!data) throw error;
        return { data: { success: true, status: 200, ...data }, status: 200, headers: {}, config: cfg };
    });
}

module.exports = { install };
