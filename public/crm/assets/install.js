// Offers to put the staff app on the phone. Shown on the sign-in and trip pages, never inside the installed app.
const box = document.getElementById('install');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const agent = navigator.userAgent;
const apple = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);
const insideAnotherApp = /FBAN|FBAV|Instagram|; wv\)/.test(agent);

function steps() {
  if (insideAnotherApp) return `Open this page in ${apple ? 'Safari' : 'Chrome'} first. It cannot be installed from inside another app.`;
  if (apple) return 'In Safari, press the Share button, then "Add to Home Screen".';
  if (/Android/.test(agent)) return 'Open the browser menu (three dots), press "Add to Home screen", then "Install".';
  return '';
}

if (box && !installed) {
  const button = box.querySelector('button');
  const help = box.querySelector('p');
  let offer = null;
  const show = () => {
    button.hidden = !offer;
    help.textContent = offer ? '' : steps();
    box.hidden = !offer && !help.textContent;
  };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; show(); });
  addEventListener('appinstalled', () => { button.hidden = true; help.textContent = 'Installed. Open it from your home screen.'; box.hidden = false; });
  button.addEventListener('click', async () => {
    const asked = offer;
    offer = null; // The browser lets each offer be used once.
    await asked.prompt();
    show();
  });
  show();
}
