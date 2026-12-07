const DISPLAY_NAME_KEY = 'fitcheck-display-name';
let displayName = '';

function readDisplayName() {
  try { displayName = (localStorage.getItem(DISPLAY_NAME_KEY) || '').trim().slice(0,40); }
  catch { displayName = ''; }
}

function renderGreeting() {
  const name = displayName || (isDemoMode ? 'Sophia' : '');
  const heading = $('#greeting-name');
  heading.textContent = name ? name + ',' : '';
  heading.hidden = !name;
  $('#greeting-line').textContent = name ? 'your closet awaits.' : 'Your closet awaits.';
}

const nameDialog = $('#display-name-dialog');
$('#edit-display-name').addEventListener('click',()=>{
  $('#display-name').value = displayName;
  $('#display-name-error').textContent = '';
  nameDialog.showModal();
});
$('#close-display-name').addEventListener('click',()=>nameDialog.close());
$('#display-name-form').addEventListener('submit',event=>{
  event.preventDefault();
  const name = $('#display-name').value.trim().slice(0,40);
  try {
    if (name) localStorage.setItem(DISPLAY_NAME_KEY,name);
    else localStorage.removeItem(DISPLAY_NAME_KEY);
  } catch {
    $('#display-name-error').textContent = 'This browser could not save your name.';
    return;
  }
  displayName = name;
  renderGreeting();
  nameDialog.close();
});
window.addEventListener('storage',event=>{
  if (event.key === DISPLAY_NAME_KEY || event.key === null) {
    readDisplayName();
    renderGreeting();
  }
});
readDisplayName();

function renderAtelier() {
  renderGreeting();
  renderDressedAvatar($('#builder-avatar'), [...selected], 'builder');
}

render();
if (storageWarning) notify(storageWarning);
