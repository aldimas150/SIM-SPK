export function bindPicDialogs(host) {
  const deletion = host.querySelector('#picDeleteDialog');
  const deleteButton = deletion.querySelector('button[type="submit"]');
  const dialog = host.querySelector('#picEditDialog');
  const fields = dialog.querySelector('form').elements;
  const alert = dialog.querySelector('[role="alert"]');
  const updateUrl = code => {
    const url = new URL(location.href);
    if (code) url.searchParams.set('edit', code);
    else url.searchParams.delete('edit');
    history.replaceState(history.state, '', url);
  };
  const click = event => {
    if (event.target === deletion || event.target.closest('[data-dismiss-delete]')) {
      if (!deleteButton.disabled) deletion.close();
      return;
    }
    const remove = event.target.closest('[aria-controls="picDeleteDialog"]');
    if (remove) {
      const { code, name, section } = remove.dataset;
      if (!code) return;
      deletion.querySelector('[name="code"]').value = code;
      deletion.querySelector('#picDeleteMessage span').textContent = [name, section, code].filter(Boolean).join(' | ');
      deletion.querySelector('[role="alert"]').hidden = true;
      deletion.showModal();
      return;
    }
    if (event.target.closest('[data-dismiss-edit]')) {
      dialog.close();
      return;
    }
    const trigger = event.target.closest('[aria-controls="picEditDialog"]');
    if (!trigger) return;
    const { code, section, name } = trigger.dataset;
    fields.code.value = fields.new_code.value = code;
    fields.section.value = section;
    fields.namedItem('name').value = name;
    alert.hidden = true;
    updateUrl(code);
    dialog.showModal();
  };
  const close = () => updateUrl(null);
  const cancel = event => {
    if (event.currentTarget.querySelector('button[type="submit"]').disabled) event.preventDefault();
  };
  host.addEventListener('click', click);
  dialog.addEventListener('close', close);
  dialog.addEventListener('cancel', cancel);
  deletion.addEventListener('cancel', cancel);
  if (fields.code.value) dialog.showModal();
  return () => {
    host.removeEventListener('click', click);
    dialog.removeEventListener('close', close);
    dialog.removeEventListener('cancel', cancel);
    deletion.removeEventListener('cancel', cancel);
    deletion.close();
    dialog.close();
  };
}
