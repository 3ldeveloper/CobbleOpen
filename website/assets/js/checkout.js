/**
 * CobbleOpen — Checkout com Mercado Pago
 * PIX (QR Code) + Cartão (MP Card Brick)
 */

'use strict';

const API = 'http://localhost:3001/api';

let mpInstance  = null;   // MercadoPago SDK
let cardBrick   = null;   // Brick ativo
let currentItem = null;   // { productId, name, price }
let pollTimer   = null;   // Polling PIX

/* ── Inicializar SDK MP ── */
async function initMP() {
  if (mpInstance) return;
  try {
    const cfg = await fetch(`${API}/config`).then(r => r.json());
    mpInstance = new MercadoPago(cfg.publicKey, { locale: 'pt-BR' });
  } catch {
    console.warn('MP SDK: sem conexão com o backend');
  }
}

/* ── Abrir checkout ── */
async function openCheckout(productId, productName, price) {
  currentItem = { productId, name: productName, price };

  // Resetar estado
  goStep('step-item');
  qs('#co-product-name').textContent = productName;
  qs('#co-product-price').textContent = `R$ ${price.toFixed(2).replace('.', ',')}`;
  qs('#co-nick').value  = '';
  qs('#co-email').value = '';
  qs('#co-cpf').value   = '';
  qs('#co-fname').value = '';
  qs('#co-lname').value = '';
  selectMethod(null);

  openCo();
  await initMP();
}

/* ── Controle do modal ── */
function openCo()  { qs('#co-overlay').classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeCo() {
  qs('#co-overlay').classList.remove('open');
  document.body.style.overflow = '';
  stopPoll();
  destroyBrick();
}

function goStep(id) {
  qsa('.co-step').forEach(s => s.classList.toggle('active', s.id === id));
}

/* ── Validação de CPF simples ── */
function cleanCPF(v) { return v.replace(/\D/g, ''); }
function validCPF(v) {
  const c = cleanCPF(v);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(c[i]) * (10 - i);
  let r = 11 - (sum % 11); if (r >= 10) r = 0;
  if (r !== parseInt(c[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(c[i]) * (11 - i);
  r = 11 - (sum % 11); if (r >= 10) r = 0;
  return r === parseInt(c[10]);
}

/* ── Mascarar CPF no input ── */
function maskCPF(el) {
  el.addEventListener('input', () => {
    let v = el.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 9)      v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    else if (v.length > 6) v = v.replace(/(\d{3})(\d{3})(\d+)/, '$1.$2.$3');
    else if (v.length > 3) v = v.replace(/(\d{3})(\d+)/, '$1.$2');
    el.value = v;
  });
}

/* ── Avançar para seleção de método ── */
function stepToMethod() {
  const nick  = qs('#co-nick').value.trim();
  const email = qs('#co-email').value.trim();
  const cpf   = qs('#co-cpf').value.trim();
  const fname = qs('#co-fname').value.trim();
  const lname = qs('#co-lname').value.trim();

  if (!nick || nick.length < 3)         return showCoError('Nick inválido (mínimo 3 caracteres).');
  if (!/^[a-zA-Z0-9_]{3,16}$/.test(nick)) return showCoError('Nick inválido — use apenas letras, números e _');
  if (!email || !email.includes('@'))   return showCoError('E-mail inválido.');
  if (!fname)                           return showCoError('Informe seu nome.');
  if (!validCPF(cpf))                   return showCoError('CPF inválido.');

  clearCoError();
  // Sincronizar preço na step-method
  const p2 = document.querySelector('#co-product-price-2');
  if (p2) p2.textContent = `R$ ${currentItem.price.toFixed(2).replace('.', ',')}`;
  goStep('step-method');
}

/* ── Seleção de método ── */
let selectedMethod = null;

function selectMethod(method) {
  selectedMethod = method;
  qsa('.method-btn').forEach(b => b.classList.toggle('active', b.dataset.method === method));
  qs('#btn-continue-method').disabled = !method;
}

async function stepToPayment() {
  if (!selectedMethod) return;
  if (selectedMethod === 'pix')  await initPix();
  if (selectedMethod === 'card') await initCard();
}

/* ══════════════════════════════════════════
   PIX
══════════════════════════════════════════ */
async function initPix() {
  goStep('step-pix');
  qs('#pix-status').textContent = '';
  qs('#pix-qr-img').src = '';
  qs('#pix-qr-img').style.display = 'none';
  qs('#pix-copy-btn').style.display = 'none';
  qs('#pix-code').value = '';
  qs('#pix-loading').style.display = 'flex';

  const payload = buildPayload();

  try {
    const res = await fetch(`${API}/pix`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      qs('#pix-loading').style.display = 'none';
      return showCoError(data.error || 'Erro ao gerar PIX.');
    }

    qs('#pix-loading').style.display = 'none';
    qs('#pix-amount').textContent = `R$ ${currentItem.price.toFixed(2).replace('.', ',')}`;
    qs('#pix-item-name').textContent = currentItem.name;

    if (data.qrCodeBase64) {
      qs('#pix-qr-img').src = `data:image/png;base64,${data.qrCodeBase64}`;
      qs('#pix-qr-img').style.display = 'block';
    }
    if (data.qrCode) {
      qs('#pix-code').value = data.qrCode;
      qs('#pix-copy-btn').style.display = 'inline-flex';
    }

    // Polling de confirmação
    startPoll(data.orderId);

  } catch {
    qs('#pix-loading').style.display = 'none';
    showCoError('Falha de conexão. Verifique sua internet.');
  }
}

function copyPixCode() {
  const code = qs('#pix-code').value;
  navigator.clipboard?.writeText(code).catch(() => {});
  const btn = qs('#pix-copy-btn');
  btn.textContent = '✓ Copiado!';
  setTimeout(() => { btn.textContent = 'Copiar código'; }, 2500);
  showToast('Código PIX copiado!');
}

/* ── Polling ── */
function startPoll(orderId) {
  stopPoll();
  let tries = 0;
  pollTimer = setInterval(async () => {
    tries++;
    if (tries > 120) { stopPoll(); return; } // 10 minutos máx.
    try {
      const r = await fetch(`${API}/payment/${orderId}/status`);
      const d = await r.json();
      if (d.status === 'delivered' || d.status === 'approved') {
        stopPoll();
        showSuccess(d.productName || currentItem.name);
      }
    } catch { /* ignora erros de rede durante polling */ }
  }, 5000);
}

function stopPoll() {
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
}

/* ══════════════════════════════════════════
   CARTÃO (MP Card Brick)
══════════════════════════════════════════ */
async function initCard() {
  goStep('step-card');
  destroyBrick();
  qs('#card-loading').style.display = 'flex';

  if (!mpInstance) {
    qs('#card-loading').style.display = 'none';
    return showCoError('SDK do Mercado Pago não carregou. Recarregue a página.');
  }

  try {
    const bricks = mpInstance.bricks();
    cardBrick = await bricks.create('cardPayment', 'mp-card-form', {
      initialization: { amount: currentItem.price },
      customization: {
        visual: {
          style: {
            theme: 'dark',
            customVariables: {
              baseColor:           '#7DCBD6',
              baseColorFirstVariant: '#56AEBB',
              buttonTextColor:     '#05181c',
              borderRadiusSmall:   '8px',
              borderRadius:        '12px',
              inputBackgroundColor: '#1c1c2c',
              cardholderNameSize:  '15px',
            },
          },
        },
        paymentMethods: { minInstallments: 1, maxInstallments: 12 },
      },
      callbacks: {
        onReady: () => {
          qs('#card-loading').style.display = 'none';
        },
        onSubmit: async (formData) => {
          await processCard(formData);
        },
        onError: (err) => {
          console.error('[CardBrick]', err);
        },
      },
    });
  } catch (err) {
    qs('#card-loading').style.display = 'none';
    showCoError('Falha ao carregar formulário de cartão. Tente PIX.');
  }
}

async function processCard(formData) {
  const submitBtn = qs('#mp-card-form .andes-button--loud');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Processando...'; }

  const payload = {
    ...buildPayload(),
    token:           formData.token,
    installments:    formData.installments,
    paymentMethodId: formData.payment_method_id,
    issuerId:        formData.issuer_id,
  };

  try {
    const res = await fetch(`${API}/card`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (data.status === 'approved') {
      destroyBrick();
      showSuccess(data.productName || currentItem.name);
      return;
    }
    if (data.status === 'in_process') {
      showCoError('Pagamento em análise. Você receberá uma notificação em breve.');
      return;
    }
    showCoError(data.message || data.error || 'Pagamento recusado.');
  } catch {
    showCoError('Erro de conexão. Tente novamente.');
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Pagar'; }
  }
}

function destroyBrick() {
  if (cardBrick) { try { cardBrick.unmount(); } catch {} cardBrick = null; }
}

/* ── Helpers ── */
function buildPayload() {
  return {
    productId:  currentItem.productId,
    nick:       qs('#co-nick').value.trim(),
    email:      qs('#co-email').value.trim(),
    firstName:  qs('#co-fname').value.trim(),
    lastName:   qs('#co-lname').value.trim(),
    cpf:        cleanCPF(qs('#co-cpf').value),
  };
}

function showSuccess(productName) {
  goStep('step-success');
  qs('#success-product').textContent = productName;
  qs('#success-nick').textContent    = qs('#co-nick').value.trim();
}

function showCoError(msg) {
  qs('#co-error').textContent = msg;
  qs('#co-error').style.display = 'block';
}
function clearCoError() {
  qs('#co-error').textContent = '';
  qs('#co-error').style.display = 'none';
}

/* ── DOM utils ── */
function qs(sel)  { return document.querySelector(sel); }
function qsa(sel) { return document.querySelectorAll(sel); }

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  // Máscara de CPF
  const cpfInput = qs('#co-cpf');
  if (cpfInput) maskCPF(cpfInput);

  // Fechar com Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && qs('#co-overlay')?.classList.contains('open')) closeCo();
  });

  // Botões de método
  qsa('.method-btn').forEach(btn => {
    btn.addEventListener('click', () => selectMethod(btn.dataset.method));
  });
});
