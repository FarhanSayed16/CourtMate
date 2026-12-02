angular.module('courtmate').factory('ToastService', function ($q) {
  const showToast = function (message, variant) {
    const container = document.getElementById('cm-toast-container');
    if (!container) return;

    const palette = {
      success: { bg: 'cm-toast-success', icon: 'bi-check-circle-fill' },
      error: { bg: 'cm-toast-danger', icon: 'bi-exclamation-triangle-fill' },
      info: { bg: 'cm-toast-info', icon: 'bi-info-circle-fill' }
    }[variant || 'info'];

    const el = document.createElement('div');
    el.className = 'toast cm-toast-item align-items-center border-0 shadow ' + palette.bg;
    el.setAttribute('role', 'alert');

    const row = document.createElement('div');
    row.className = 'd-flex';

    const body = document.createElement('div');
    body.className = 'toast-body d-flex align-items-center gap-2';
    const icon = document.createElement('i');
    icon.className = 'bi ' + palette.icon;
    const text = document.createElement('span');
    text.textContent = message || 'Done';
    body.appendChild(icon);
    body.appendChild(text);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-close btn-close-white me-2 m-auto';
    closeBtn.setAttribute('data-bs-dismiss', 'toast');
    closeBtn.setAttribute('aria-label', 'Close');

    row.appendChild(body);
    row.appendChild(closeBtn);
    el.appendChild(row);
    container.appendChild(el);

    const instance = new bootstrap.Toast(el, { delay: 3600 });
    el.addEventListener('hidden.bs.toast', function () {
      el.remove();
    });
    instance.show();
  };

  return {
    success: function (msg) { showToast(msg, 'success'); },
    error: function (msg) { showToast(msg, 'error'); },
    info: function (msg) { showToast(msg, 'info'); },
    /** Open the shared Bootstrap confirmation modal and resolve true if confirmed. */
    confirm: function (opts) {
      const deferred = $q.defer();
      const modalEl = document.getElementById('cmConfirmModal');
      const titleEl = document.getElementById('cmConfirmTitle');
      const msgEl = document.getElementById('cmConfirmMessage');
      const btnEl = document.getElementById('cmConfirmBtn');

      if (!modalEl || !btnEl) {
        deferred.resolve(false);
        return deferred.promise;
      }

      titleEl.textContent = (opts && opts.title) || 'Confirm Action';
      msgEl.textContent = (opts && opts.message) || 'Are you sure?';
      btnEl.textContent = (opts && opts.confirmText) || 'Confirm';
      btnEl.className = 'btn px-3 ' + ((opts && opts.btnClass) || 'btn-danger');

      let resolved = false;
      const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

      const onConfirm = function () {
        resolved = true;
        cleanup();
        modal.hide();
        deferred.resolve(true);
      };

      const onHide = function () {
        cleanup();
        if (!resolved) deferred.resolve(false);
      };

      const cleanup = function () {
        btnEl.removeEventListener('click', onConfirm);
        modalEl.removeEventListener('hidden.bs.modal', onHide);
      };

      btnEl.addEventListener('click', onConfirm);
      modalEl.addEventListener('hidden.bs.modal', onHide);
      modal.show();

      return deferred.promise;
    }
  };
});
