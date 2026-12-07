/* ============================================================
   أنامل — التفاعلات
   ============================================================ */
(function () {
  'use strict';

  /* ---------- السنة في التذييل ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- النافذة المنبثقة للدفع ---------- */
  var modal = document.getElementById('paymentModal');
  var openers = document.querySelectorAll('[data-open-payment]');
  var closers = document.querySelectorAll('[data-close-payment]');
  var lastFocused = null;

  function openModal() {
    if (!modal || modal.classList.contains('is-open')) return;
    lastFocused = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    openers.forEach(function (btn) { btn.setAttribute('aria-expanded', 'true'); });

    var closeBtn = modal.querySelector('.modal__close');
    if (closeBtn) {
      window.setTimeout(function () { closeBtn.focus(); }, 80);
    }
  }

  function closeModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    openers.forEach(function (btn) { btn.setAttribute('aria-expanded', 'false'); });
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  openers.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      openModal();
    });
  });

  closers.forEach(function (el) {
    el.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', function (e) {
    if (!modal || !modal.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      closeModal();
      return;
    }

    if (e.key === 'Tab') {
      var focusables = modal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* ---------- حفظ جهة الاتصال (vCard) ---------- */
  var saveBtn = document.getElementById('saveContact');

  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(function () {
      el.classList.remove('show');
    }, 2800);
  }

  /* ---------- نسخ كود شام كاش ---------- */
  var copyButtons = document.querySelectorAll('[data-copy-code]');

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function markCopied(btn) {
    var label = btn.querySelector('span');
    if (label) {
      if (!btn.dataset.originalLabel) {
        btn.dataset.originalLabel = label.textContent;
      }
      label.textContent = 'تم النسخ';
    }
    btn.classList.add('is-copied');
    window.clearTimeout(btn._copyTimer);
    btn._copyTimer = window.setTimeout(function () {
      btn.classList.remove('is-copied');
      if (label) label.textContent = btn.dataset.originalLabel || 'نسخ';
    }, 2200);
  }

  copyButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var code = btn.getAttribute('data-copy-code') || '';
      if (!code) return;

      var finish = function (ok) {
        if (ok) {
          markCopied(btn);
          toast('تم نسخ كود شام كاش');
        } else {
          toast('تعذّر النسخ — يمكنك تحديد الكود يدويًا');
        }
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(code).then(function () {
          finish(true);
        }, function () {
          finish(fallbackCopy(code));
        });
      } else {
        finish(fallbackCopy(code));
      }
    });
  });

  /* ---------- رمز QR ومشاركة الصفحة ---------- */
  var shareCard = document.querySelector('.share-card');
  var qrFrame = document.getElementById('qrFrame');
  var qrInstance = null;

  function getShareUrl() {
    var custom = shareCard ? (shareCard.getAttribute('data-share-url') || '').trim() : '';
    if (custom) return custom;
    return window.location.href.split('#')[0];
  }

  /*
   * رسم رمز QR على لوحة رسم عالية الدقة مع الشعار في المنتصف،
   * لإتاحة تحميله كصورة PNG جاهزة للطباعة أو المشاركة.
   */
  function renderQrToCanvas(callback) {
    if (!qrInstance || typeof document === 'undefined') {
      callback(null);
      return;
    }

    var count = qrInstance.getModuleCount();
    var quiet = 4;
    var target = 1200;
    var scale = Math.max(8, Math.floor(target / (count + quiet * 2)));
    var size = (count + quiet * 2) * scale;

    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#1d1418';
    for (var row = 0; row < count; row += 1) {
      for (var col = 0; col < count; col += 1) {
        if (qrInstance.isDark(row, col)) {
          ctx.fillRect((col + quiet) * scale, (row + quiet) * scale, scale + 0.5, scale + 0.5);
        }
      }
    }

    var cx = size / 2;
    var cy = size / 2;
    var disc = size * 0.23;

    ctx.beginPath();
    ctx.arc(cx, cy, disc / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(3, size / 260);
    ctx.strokeStyle = '#c9a45c';
    ctx.stroke();

    var finish = function () {
      callback(canvas);
    };

    var logoData = window.ANAMIL_LOGO_DATA_URL;
    if (!logoData) {
      finish();
      return;
    }

    var logo = new Image();
    logo.onload = function () {
      var logoSize = disc * 0.78;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, logoSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logo, cx - logoSize / 2, cy - logoSize / 2, logoSize, logoSize);
      ctx.restore();
      finish();
    };
    logo.onerror = finish;
    logo.src = logoData;
  }

  function setupQrDownload() {
    var downloadBtn = document.getElementById('downloadQr');
    if (!downloadBtn) return;

    downloadBtn.addEventListener('click', function () {
      if (downloadBtn.disabled) return;

      var label = downloadBtn.querySelector('span');
      var original = label ? label.textContent : '';

      downloadBtn.disabled = true;
      if (label) label.textContent = 'جارٍ تجهيز الرمز…';

      var restore = function () {
        downloadBtn.disabled = false;
        if (label) label.textContent = original;
      };

      if (!qrInstance) {
        restore();
        toast('تعذّر إنشاء رمز QR — أعد تحميل الصفحة');
        return;
      }

      renderQrToCanvas(function (canvas) {
        if (!canvas) {
          restore();
          toast('تعذّر تجهيز الرمز — جرّب مرة أخرى');
          return;
        }

        var finish = function () {
          restore();
        };

        try {
          if (canvas.toBlob) {
            canvas.toBlob(function (blob) {
              if (!blob) {
                restore();
                toast('تعذّر تجهيز ملف الصورة — جرّب مرة أخرى');
                return;
              }
              var href = URL.createObjectURL(blob);
              var link = document.createElement('a');
              link.href = href;
              link.download = 'anamil-qr.png';
              link.style.display = 'none';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              window.setTimeout(function () { URL.revokeObjectURL(href); }, 4000);
              finish();
              toast('تم تحميل رمز QR بدقة عالية');
            }, 'image/png');
          } else {
            var dataHref = canvas.toDataURL('image/png');
            var dataLink = document.createElement('a');
            dataLink.href = dataHref;
            dataLink.download = 'anamil-qr.png';
            dataLink.style.display = 'none';
            document.body.appendChild(dataLink);
            dataLink.click();
            document.body.removeChild(dataLink);
            finish();
            toast('تم تحميل رمز QR بدقة عالية');
          }
        } catch (err) {
          restore();
          toast('تعذّر حفظ الصورة — جرّب متصفحًا آخر');
        }
      });
    });
  }

  function setupShare() {
    if (!shareCard) return;

    var url = getShareUrl();
    var copyLinkBtn = document.getElementById('copyPageLink');
    var waShare = document.getElementById('shareWhatsApp');
    var note = document.getElementById('qrNote');

    if (waShare) {
      waShare.href = 'https://wa.me/?text=' + encodeURIComponent('صفحة محل أنامل: ' + url);
    }

    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', function () {
        var finish = function (ok) {
          if (ok) {
            markCopied(copyLinkBtn);
            toast('تم نسخ رابط الصفحة');
          } else {
            toast('تعذّر نسخ الرابط — يمكنك نسخه من شريط العنوان');
          }
        };

        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(url).then(function () {
            finish(true);
          }, function () {
            finish(fallbackCopy(url));
          });
        } else {
          finish(fallbackCopy(url));
        }
      });
    }

    if (note && !/^https?:$/.test(window.location.protocol)) {
      note.hidden = false;
    }

    if (!qrFrame) return;

    if (typeof qrcode !== 'function') {
      qrFrame.innerHTML = '<span class="qr-loading">تعذّر تحميل مولد رمز QR</span>';
      return;
    }

    try {
      qrInstance = qrcode(0, 'H');
      qrInstance.addData(url);
      qrInstance.make();
      qrFrame.innerHTML = qrInstance.createSvgTag({
        cellSize: 8,
        margin: 32,
        scalable: true,
        alt: { text: 'رمز QR لصفحة محل أنامل' }
      }) + '<span class="qr-logo" aria-hidden="true"><img src="logo.jpg" alt=""></span>';
    } catch (err) {
      qrInstance = null;
      qrFrame.innerHTML = '<span class="qr-loading">تعذّر إنشاء رمز QR</span>';
    }
  }

  setupShare();
  setupQrDownload();

  function buildVCard() {
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N;CHARSET=UTF-8:أنامل;;;;',
      'FN;CHARSET=UTF-8:محل أنامل',
      'ORG;CHARSET=UTF-8:محل أنامل',
      'TEL;TYPE=CELL:+963992240454',
      'END:VCARD',
      ''
    ].join('\r\n');
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', function () {
      try {
        var blob = new Blob([buildVCard()], { type: 'text/vcard;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'Anamil.vcf';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        toast('تم تجهيز جهة الاتصال — افتح الملف لحفظ الرقم');
      } catch (err) {
        toast('تعذّر إنشاء جهة الاتصال، جرّب الاتصال مباشرة على الرقم');
      }
    });
  }

  /* ---------- ظهور العناصر أثناء التمرير ---------- */
  var reveals = document.querySelectorAll('.reveal');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window && !reduceMotion) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(function (el) { observer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }
})();
