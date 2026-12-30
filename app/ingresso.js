// DE CIA · Scena d'ingresso di fiuu: una stazione vista dall'alto con due treni.
// Uno è fermo, l'altro arriva e si ferma. Quando l'accesso riesce, quello arrivato riparte
// e si apre l'app. La scena sta dietro alla scelta del profilo e all'accesso (vedi app.css, "Ingresso").
// Con "Riduci il movimento" i due treni sono già fermi e l'app si apre con una dissolvenza.
window.INGRESSO = (function () {
  const el = document.getElementById('ingresso');
  const B = document.body.classList;
  const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const senzaMoto = () => document.documentElement.classList.contains('meno-movimento') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Un treno lungo 900: muso a destra, 4 carrozze. Il tetto è bianco, il fianco ha i finestrini.
  const CASSA = 'M0 4H806C846 4 878 13 892 24C899 30 895 37 880 38H0Z';
  const treno = (id) => `<svg viewBox="0 0 900 48" width="900" height="48">
      <defs><clipPath id="${id}"><path d="${CASSA}"/></clipPath></defs>
      <path d="${CASSA}" transform="translate(-3 7)" fill="#071538" opacity=".28"/>
      <g clip-path="url(#${id})">
        <path d="${CASSA}" fill="#fff"/>
        <path d="M0 24H900V40H0Z" fill="#E6EEFF"/>
        <path d="M0 35.5H900V40H0Z" fill="#6192FC"/>
        ${[0, 1, 2, 3].map((n) => { const x = n * 208; return `
        <rect x="${x + 16}" y="9" width="150" height="8" rx="3" fill="#ECEFF6"/>
        <path d="M${x + 60} 9V17M${x + 104} 9V17" stroke="#fff" stroke-width="2"/>
        <rect x="${x + 34}" y="25.5" width="${n === 3 ? 130 : 128}" height="6" rx="3" fill="#0C1229"/>
        <rect x="${x + 18}" y="25" width="9" height="10.5" rx="2" fill="#B0C9FE"/>
        ${n ? `<path d="M${x} 0V40" stroke="#889AC5" stroke-width="3"/>` : ''}`; }).join('')}
        <rect x="796" y="25.5" width="26" height="6" rx="3" fill="#0C1229"/>
        <path d="M838 9.5C856 12 869 16.5 877 21.5C866 23.5 850 23 843 20.5C838 18.5 836 13 838 9.5Z" fill="#0C1229"/>
      </g></svg>`;
  const linee = (y) => `<path d="M-1200 ${y - 9}H1600M-1200 ${y + 11}H1600" stroke="#546EAB" stroke-width="2.5"/><path d="M-1200 ${y + 1}H1600" stroke="#35508B" stroke-width="28" stroke-dasharray="4 10"/>`;
  el.innerHTML = `<div class="scena-st">
      <svg class="fondo-st" viewBox="0 0 390 262" width="390" height="262">
        <g class="stazione-st">
        <g fill="#071538" opacity=".22"><rect x="-1200" y="66" width="1462" height="42" rx="7"/><rect x="-1200" y="50" width="1246" height="34" rx="7"/></g>
        <rect x="-1200" y="58" width="1458" height="44" rx="6" fill="#35508B"/>
        <rect x="-1200" y="42" width="1242" height="34" rx="6" fill="#4466B0"/>
        <path d="M62 80H168" stroke="#8DB1FD" stroke-width="10" stroke-linecap="round"/><path d="M200 80H226" stroke="#8DB1FD" stroke-width="10" stroke-linecap="round"/>
        </g>
        <rect x="-1200" y="108" width="2800" height="20" fill="#4466B0"/><path d="M-1200 126.5H1600" stroke="#B0C9FE" stroke-width="2" stroke-dasharray="7 5"/>
        ${linee(151)}
        <rect x="-1200" y="175" width="2800" height="19" fill="#4466B0"/><path d="M-1200 176.5H1600M-1200 192.5H1600" stroke="#B0C9FE" stroke-width="2" stroke-dasharray="7 5"/>
        ${linee(217)}
        <rect x="-1200" y="240" width="2800" height="60" fill="#4466B0"/><path d="M-1200 241.5H1600" stroke="#B0C9FE" stroke-width="2" stroke-dasharray="7 5"/>
        <circle cx="316" cy="184.5" r="4.5" fill="none" stroke="#FFFFFF" stroke-width="3"/>
      </svg>
      <div class="treno-st fermo">${treno('st-a')}</div>
      <div class="treno-st mobile"><div>${treno('st-b')}</div></div>
      <svg class="fondo-st" viewBox="0 0 390 262" width="390" height="262">
        <rect x="-1200" y="122" width="1290" height="122" rx="6" fill="#071538" opacity=".16"/>
        <rect x="-1200" y="116" width="1286" height="122" rx="6" fill="#6192FC" opacity=".8"/>
        <path d="M-10 116V238M22 116V238M54 116V238M-1200 177H86" stroke="#B0C9FE" stroke-width="1.5" opacity=".8"/>
      </svg>
    </div>
    <p class="scritta-st" role="status"></p>`;
  const mobile = el.querySelector('.mobile');
  const scritta = el.querySelector('.scritta-st');
  let inPartenza = false;
  let dopo = null; // da fare quando la scena se n'è andata (es. la guida dell'app)

  // tipo: 'profilo', 'accesso' oppure '' (pagine in cui la scena non c'è)
  function mostra(tipo) {
    if (inPartenza) return;
    B.toggle('fuori', Boolean(tipo));
    B.toggle('fuori-accesso', tipo === 'accesso');
    el.hidden = !tipo;
  }
  function arriva() {
    if (!inPartenza && mobile.className === 'treno-st mobile') mobile.classList.add('arrivo');
  }
  // Ritorno da Google: la scena copre subito la pagina, con i due treni già fermi
  function prepara() {
    inPartenza = true;
    el.hidden = false;
    mobile.className = 'treno-st mobile pronto';
    B.add('in-partenza');
  }
  // Fa ripartire il treno; la promessa finisce quando si può disegnare l'app
  async function parti(testo) {
    inPartenza = true;
    scritta.textContent = testo;
    B.add('in-partenza');
    if (senzaMoto()) return attendi(500);
    await attendi(350); // prima la scheda lascia libera la scena
    mobile.className = 'treno-st mobile partenza';
    return attendi(1350);
  }
  // Toglie la scena e mostra l'app
  function scopri(fatto) {
    dopo = fatto;
    B.remove('fuori', 'fuori-accesso');
    el.classList.add('via');
    setTimeout(() => {
      inPartenza = false;
      B.remove('in-partenza');
      el.classList.remove('via');
      el.hidden = true;
      scritta.textContent = '';
      mobile.className = 'treno-st mobile';
      if (dopo) dopo();
    }, senzaMoto() ? 60 : 400);
  }
  return { mostra, arriva, prepara, parti, scopri, attivo: () => inPartenza };
})();
