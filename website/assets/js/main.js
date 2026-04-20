'use strict';

/* ── NAV ── */
const navLinks = document.querySelectorAll('.nav-link');

function showSection(id) {
  document.querySelectorAll('.sec').forEach(s => s.classList.remove('active'));
  navLinks.forEach(n => n.classList.remove('active'));

  const sec = document.getElementById('s-' + id);
  if (sec) sec.classList.add('active');

  navLinks.forEach(n => { if (n.dataset.s === id) n.classList.add('active'); });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

navLinks.forEach(n => n.addEventListener('click', e => {
  e.preventDefault();
  showSection(n.dataset.s);
}));

/* ── IP COPY ── */
function copyIP() {
  const ip = 'jogar.cobbleopen.com.br';
  navigator.clipboard?.writeText(ip).catch(() => {});
  showToast('IP copiado: ' + ip);
}

/* ── ONLINE PLAYERS ── */
async function fetchPlayers() {
  const els = [document.getElementById('playerCount'), document.getElementById('sidebarPlayers')];
  try {
    const r = await fetch('https://api.mcsrvstat.us/3/jogar.cobbleopen.com.br', {
      signal: AbortSignal.timeout(6000)
    });
    const d = await r.json();
    const count = d?.online ? (d.players?.online ?? 0) : null;
    els.forEach(el => { if (el) el.textContent = count !== null ? count : '—'; });
  } catch {
    els.forEach(el => { if (el) el.textContent = '—'; });
  }
}
fetchPlayers();
setInterval(fetchPlayers, 60_000);

/* ── POKÉMON FILTER ── */
function filterPoke(cat, btn) {
  document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.pk').forEach(card => {
    card.classList.toggle('hidden', cat !== 'all' && card.dataset.cat !== cat);
  });
}

/* ── CART / BUY ── */
// Mapa: nome legível → productId do backend
const PRODUCT_MAP = {
  'VIP Bulbasaur':                    'vip_bulbasaur',
  'VIP Charmander':                   'vip_charmander',
  'VIP Squirtle':                     'vip_squirtle',
  'VIP Pikachu':                      'vip_pikachu',
  'VIP Charizard':                    'vip_charizard',
  'VIP Mewtwo':                       'vip_mewtwo',
  'Upgrade Bulbasaur→Charmander':     'upg_bulbasaur_charmander',
  'Upgrade Charmander→Squirtle':      'upg_charmander_squirtle',
  'Upgrade Squirtle→Pikachu':         'upg_squirtle_pikachu',
  'Upgrade Pikachu→Charizard':        'upg_pikachu_charizard',
  'Upgrade Charizard→Mewtwo':         'upg_charizard_mewtwo',
  'Caixa Anime I':                    'caixa_anime_i',
  'Token Mewtwo Goku':                'token_mewtwo_goku',
  'Token Ninetales Kurama':           'token_ninetales_kurama',
  'Token Zoroark Sasuke':             'token_zoroark_sasuke',
  'Token Greninja Kakashi':           'token_greninja_kakashi',
  'Token Lucario Gohan':              'token_lucario_gohan',
  'Token Alakazam Gojo':              'token_alakazam_gojo',
  'Token Gengar Sukuna':              'token_gengar_sukuna',
  'Bulbasaur':                        'poke_bulbasaur',
  'Charmander':                       'poke_charmander',
  'Squirtle':                         'poke_squirtle',
  'Chikorita':                        'poke_chikorita',
  'Dragonite':                        'poke_dragonite',
  'Tyranitar':                        'poke_tyranitar',
  'Garchomp':                         'poke_garchomp',
  'Articuno':                         'poke_articuno',
  'Mewtwo':                           'poke_mewtwo',
  'Lugia':                            'poke_lugia',
  'Pikachu Shiny':                    'poke_pikachu_shiny',
  'Charizard Shiny':                  'poke_charizard_shiny',
  'Gyarados Shiny':                   'poke_gyarados_shiny',
  'Pacote Iniciante':                 'pacote_iniciante',
  'Pacote Aventureiro':               'pacote_aventureiro',
  'Pacote Campeão':                   'pacote_campeao',
  '1.000 PokéCoins':                  'coins_1000',
  '5.000 PokéCoins':                  'coins_5000',
  '15.000 PokéCoins':                 'coins_15000',
  '50.000 PokéCoins':                 'coins_50000',
};

const PRICE_MAP = {
  vip_bulbasaur: 8.49,    vip_charmander: 16.99, vip_squirtle: 24.99,
  vip_pikachu: 37.99,     vip_charizard: 59.99,  vip_mewtwo: 99.99,
  upg_bulbasaur_charmander: 8.99, upg_charmander_squirtle: 8.49,
  upg_squirtle_pikachu: 13.49,    upg_pikachu_charizard: 22.49,
  upg_charizard_mewtwo: 40.49,
  caixa_anime_i: 14.99,
  token_mewtwo_goku: 49.99,    token_ninetales_kurama: 49.99,
  token_zoroark_sasuke: 29.99, token_greninja_kakashi: 29.99,
  token_lucario_gohan: 29.99,  token_alakazam_gojo: 19.99,
  token_gengar_sukuna: 19.99,
  poke_bulbasaur: 9.99, poke_charmander: 9.99, poke_squirtle: 9.99,
  poke_chikorita: 9.99, poke_dragonite: 24.99, poke_tyranitar: 24.99,
  poke_garchomp: 24.99, poke_articuno: 39.99,  poke_mewtwo: 59.99,
  poke_lugia: 49.99, poke_pikachu_shiny: 19.99, poke_charizard_shiny: 44.99,
  poke_gyarados_shiny: 34.99,
  pacote_iniciante: 29.99, pacote_aventureiro: 64.99, pacote_campeao: 129.99,
  coins_1000: 4.99, coins_5000: 19.99, coins_15000: 49.99, coins_50000: 149.99,
};

function addCart(name) {
  const productId = PRODUCT_MAP[name];
  const price     = productId ? PRICE_MAP[productId] : 0;
  if (productId && price) {
    openCheckout(productId, name, price);
  } else {
    showToast('Produto em breve: ' + name);
  }
}

/* ── MODAL ── */
const overlay = document.getElementById('overlay');
const modalBody = document.getElementById('modal-body');

function closeModal() {
  overlay.classList.remove('open');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

const vips = {
  bulbasaur: {
    icon: '🌿', name: 'VIP Bulbasaur', rank: 'RANK I',
    color: '#6ee27a',
    perks: [
      'Tag <b>[Bulbasaur]</b> colorida no chat',
      '1 home extra (/sethome)',
      '/nick — apelido com cor personalizada',
      'Partícula cosmética: folhas verdes flutuantes',
      'Acesso ao canal VIP no Discord',
      'Prioridade na fila de entrada',
    ],
    price: 'R$ 8,49', orig: 'R$ 9,99',
    note: 'Permanente. Transferível entre temporadas.',
  },
  charmander: {
    icon: '🔥', name: 'VIP Charmander', rank: 'RANK II',
    color: '#ff7a50',
    perks: [
      'Tudo do VIP Bulbasaur',
      'Tag <b>[Charmander]</b> laranja no chat',
      '3 homes extras',
      '/fly nas zonas de cidade',
      'Partícula: chamas alaranjadas',
      '1 Caixa Anime por mês',
    ],
    price: 'R$ 16,99', orig: 'R$ 19,99',
    note: 'Caixa mensal entregue automaticamente todo dia 1.',
  },
  squirtle: {
    icon: '💧', name: 'VIP Squirtle', rank: 'RANK III',
    color: '#7DCBD6',
    perks: [
      'Tudo do VIP Charmander',
      'Tag <b>[Squirtle]</b> azul no chat',
      '5 homes extras',
      '/kit vip semanal renovável',
      'Partícula: bolhas d\'água flutuantes',
      '2 Caixas Anime por mês',
      'Skin de personagem (Fabric Tailor)',
    ],
    price: 'R$ 24,99', orig: 'R$ 29,99',
    note: 'O rank mais popular do servidor.',
  },
  pikachu: {
    icon: '⚡', name: 'VIP Pikachu', rank: 'RANK IV',
    color: '#f5e840',
    perks: [
      'Tudo do VIP Squirtle',
      'Tag <b>[Pikachu]</b> amarela brilhante',
      '10 homes extras',
      '/kit vip diário renovável',
      'Partícula: raios elétricos',
      '3 Caixas Anime por mês',
      'Criação de warp público próprio',
    ],
    price: 'R$ 37,99', orig: 'R$ 44,99',
    note: 'Para quem quer um impacto maior no servidor.',
  },
  charizard: {
    icon: '🐉', name: 'VIP Charizard', rank: 'RANK V',
    color: '#ff6030',
    perks: [
      'Tudo do VIP Pikachu',
      'Tag <b>[Charizard]</b> vermelha flamejante',
      'Homes ilimitadas',
      '/trail — rastro cosmético customizável',
      'Partícula: fogo dracônico roxo',
      '5 Caixas Anime por mês',
      '1 Token de skin garantido por mês',
      'Nome no Hall da Fama do servidor',
    ],
    price: 'R$ 59,99', orig: 'R$ 69,99',
    note: 'Token mensal é de qualquer raridade do pool.',
  },
  mewtwo: {
    icon: '🔮', name: 'VIP Mewtwo', rank: 'RANK LENDA',
    color: '#c084fc',
    perks: [
      'Tudo do VIP Charizard',
      'Tag <b>[MEWTWO]</b> holográfica animada única',
      'Partícula: aura psíquica roxa',
      '10 Caixas Anime por mês',
      '1 Token <b>Lendário</b> garantido mensalmente',
      'Badge exclusivo e permanente no Discord',
      'Acesso VIP garantido a todos os eventos',
      'Suporte prioritário 24h com a staff',
      'Voto em decisões do servidor',
    ],
    price: 'R$ 99,99', orig: null,
    note: '⚠ Rank máximo. Vagas limitadas.',
  },
};

function openVipModal(id) {
  const v = vips[id];
  if (!v) return;
  modalBody.innerHTML = `
    <div style="margin-bottom:1.25rem">
      <div style="font-size:.65rem;font-weight:700;letter-spacing:2px;color:${v.color};margin-bottom:4px">${v.rank}</div>
      <div style="font-size:1.5rem;margin-bottom:2px">${v.icon}</div>
      <div style="font-family:'Space Grotesk',sans-serif;font-size:1.3rem;font-weight:700;color:#fff">${v.name}</div>
    </div>
    <ul style="list-style:none;display:flex;flex-direction:column;gap:6px;margin-bottom:1.5rem">
      ${v.perks.map(p => `<li style="font-size:.85rem;color:#b0b0c8;padding-left:14px;position:relative">
        <span style="position:absolute;left:0;color:${v.color}">·</span>${p}
      </li>`).join('')}
    </ul>
    <div style="background:rgba(0,0,0,.3);border-radius:8px;padding:12px 16px;margin-bottom:1rem">
      <div style="font-size:.68rem;color:#666;text-transform:uppercase;letter-spacing:1px;margin-bottom:3px">Preço</div>
      ${v.orig ? `<span style="color:#44445a;font-size:.82rem;text-decoration:line-through;margin-right:8px">${v.orig}</span>` : ''}
      <span style="font-size:1.4rem;font-weight:800;color:#22c55e">${v.price}</span>
      <div style="font-size:.75rem;color:#555;margin-top:3px">${v.note}</div>
    </div>
    <button class="btn-solid full-btn" onclick="closeModal();addCart('${v.name}')">Comprar ${v.name}</button>
  `;
  overlay.classList.add('open');
}

const skins = {
  mewtwo_goku: {
    rarity: 'LENDÁRIA', rc: '#7DCBD6', anime: 'Dragon Ball Z',
    icon: '🧬', name: 'Mewtwo × Goku Perfeito', poke: '#150 Mewtwo',
    desc: 'A genética de Mewtwo combinada com a força máxima de Goku. Aura dourada de Ki envolvendo o corpo inteiro, cabelos loiros eretos e olhos turquesa brilhando. Visual baseado na forma Perfeita do Goku instinto Supremo.',
    fx: 'Aura dourada pulsante + partículas de Ki',
    chance: '1%',
  },
  ninetales_kurama: {
    rarity: 'LENDÁRIA', rc: '#7DCBD6', anime: 'Naruto',
    icon: '🦊', name: 'Ninetales × Kurama', poke: '#38 Ninetales',
    desc: 'Ninetales reestilizado como Kurama, a Besta de Nove Caudas. Pelagem laranja-avermelhada com marcas negras, olhos rubis e nove caudas com chamas ativas. Aura de chakra bijuu vermelho.',
    fx: 'Chakra vermelho + caudas com partículas de fogo',
    chance: '1%',
  },
  zoroark_sasuke: {
    rarity: 'ÉPICA', rc: '#f59e0b', anime: 'Naruto Shippuden',
    icon: '🌑', name: 'Zoroark × Sasuke Uchiha', poke: '#571 Zoroark',
    desc: 'Zoroark com o visual e armadura de Sasuke adulto. Sharingan brilhando no olho esquerdo, Rinnegan roxo no direito. Capa azul marinho e a espada Chidori na cauda.',
    fx: 'Partículas de Mangekyou Sharingan flutuando',
    chance: '3%',
  },
  greninja_kakashi: {
    rarity: 'ÉPICA', rc: '#f59e0b', anime: 'Naruto',
    icon: '🥷', name: 'Greninja × Kakashi Hatake', poke: '#658 Greninja',
    desc: 'Greninja com o manto cinza e bandana de Konoha de Kakashi. Sharingan sob o bandana e a língua virou a máscara ninja. Efeito de relâmpago azul de Chidori nas patas.',
    fx: 'Relâmpagos de Chidori azul nas mãos',
    chance: '3%',
  },
  lucario_gohan: {
    rarity: 'ÉPICA', rc: '#f59e0b', anime: 'Dragon Ball Z',
    icon: '💙', name: 'Lucario × Son Gohan', poke: '#448 Lucario',
    desc: 'Lucario com o uniforme de Gohan Super Saiyajin 2. Aura dourada, cabelos eretos com faíscas elétricas. Bandana de treino estilo Piccolo. Visual da saga Cell.',
    fx: 'Raios elétricos dourados + aura SSJ',
    chance: '3%',
  },
  alakazam_gojo: {
    rarity: 'RARA', rc: '#a855f7', anime: 'Jujutsu Kaisen',
    icon: '🤍', name: 'Alakazam × Satoru Gojo', poke: '#65 Alakazam',
    desc: 'Alakazam com o uniforme escolar de Gojo e a venda branca característica. As colheres viram os dedos do Infinito. Brilho especial de Domínio Ilimitado ao usar golpes.',
    fx: 'Aura de Infinito azul-branco ao redor do corpo',
    chance: '7%',
  },
  gengar_sukuna: {
    rarity: 'RARA', rc: '#a855f7', anime: 'Jujutsu Kaisen',
    icon: '👹', name: 'Gengar × Ryomen Sukuna', poke: '#94 Gengar',
    desc: 'Gengar coberto de marcas tatuadas de Sukuna. Quatro olhos vermelhos brilhando intensamente e boca extra nas costas com sorriso sinistro. Aura de maldição roxa.',
    fx: 'Partículas de maldição + olhos extras pulsando',
    chance: '7%',
  },
  infernape_yuji: {
    rarity: 'INCOMUM', rc: '#60a5fa', anime: 'Jujutsu Kaisen',
    icon: '🔥', name: 'Infernape × Yuji Itadori', poke: '#392 Infernape',
    desc: 'Infernape com a personalidade de Yuji e marcas sutis de Sukuna. Uniforme de feiticeiro Jujutsu. Usa o Golpe Divergente com as patas, gerando impactos explosivos.',
    fx: 'Chamas rosas de energia amaldiçoada',
    chance: '15%',
  },
  tyranitar_eren: {
    rarity: 'INCOMUM', rc: '#60a5fa', anime: 'Attack on Titan',
    icon: '⚔️', name: 'Tyranitar × Eren Yeager', poke: '#248 Tyranitar',
    desc: 'Tyranitar no visual do Titã Fundador de Eren. Ossos expostos na espinha, espinha dorsal luminosa em verde e o rugido característico. Cristais de Titan no dorso.',
    fx: 'Vapor de transformação + raios dourados',
    chance: '15%',
  },
  scizor_levi: {
    rarity: 'COMUM', rc: '#888', anime: 'Attack on Titan',
    icon: '🗡️', name: 'Scizor × Levi Ackerman', poke: '#212 Scizor',
    desc: 'Scizor com o uniforme da Legião de Reconhecimento e as Manobras Tridimensionais. As pinças transformadas em espadas de aço polido reluzente.',
    fx: 'Trilha de vento cortante ao se mover',
    chance: '30%',
  },
  gallade_zoro: {
    rarity: 'COMUM', rc: '#888', anime: 'One Piece',
    icon: '🌊', name: 'Gallade × Roronoa Zoro', poke: '#475 Gallade',
    desc: 'Gallade no estilo do Caçador de Piratas. Três katanas — Wado Ichimonji, Sandai Kitetsu e Enma — no lugar das lâminas de cotovelo. Bandana verde e cicatriz no olho esquerdo.',
    fx: 'Trilha de corte verde ao atacar',
    chance: '30%',
  },
};

function openSkinModal(id) {
  const s = skins[id];
  if (!s) return;
  modalBody.innerHTML = `
    <div style="margin-bottom:1.1rem">
      <div style="font-size:.62rem;font-weight:700;letter-spacing:2px;color:${s.rc};margin-bottom:3px">${s.rarity} · ${s.anime}</div>
      <div style="font-size:1.75rem;line-height:1;margin:4px 0">${s.icon}</div>
      <div style="font-family:'Space Grotesk',sans-serif;font-size:1.2rem;font-weight:700;color:#fff">${s.name}</div>
      <div style="font-size:.75rem;color:#555;font-family:monospace;margin-top:2px">${s.poke}</div>
    </div>
    <div style="background:rgba(0,0,0,.3);border-radius:8px;padding:13px;margin-bottom:1rem;font-size:.86rem;color:#a0a0c0;line-height:1.6">${s.desc}</div>
    <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:1.25rem">
      <div style="font-size:.82rem;color:#666">✦ <span style="color:#b0b0c8">Efeito:</span> ${s.fx}</div>
      <div style="font-size:.82rem;color:#666">🎲 <span style="color:#b0b0c8">Chance na caixa:</span> <b style="color:${s.rc}">${s.chance}</b></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-outline" onclick="closeModal();addCart('Caixa Anime I')">Comprar Caixa</button>
      <button class="btn-solid" onclick="closeModal();addCart('Token ${s.name}')">Comprar Token</button>
    </div>
  `;
  overlay.classList.add('open');
}

/* ── TOAST ── */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ── INIT ── */
showSection('home');
