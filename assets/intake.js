/* ============================================================
   免注册需求表单
   依赖 assets/supabase-lazy.js + assets/supabase-config.js
   ============================================================ */
(function () {
  'use strict';

  var form = document.getElementById('intakeForm');
  if (!form) return;

  var msg = document.getElementById('intakeMsg');
  var submit = document.getElementById('intakeSubmit');
  var result = document.getElementById('intakeResult');
  var codeEl = document.getElementById('intakeCode');
  var copyBtn = document.getElementById('copyIntakeCode');
  var trackLink = document.getElementById('trackIntakeLink');
  var agree = document.getElementById('intakeAgree');

  if (!window.DSH_SUPABASE) {
    setMessage('表单暂时不可用，请从首页联系方式找店主。', 'error');
    submit.disabled = true;
    return;
  }

  var visitorMemory = '';

  function setMessage(text, type) {
    msg.textContent = text || '';
    msg.className = 'intake-msg' + (type ? ' is-' + type : '');
  }

  function friendlyError(err) {
    var text = (err && (err.message || err.details || err.hint)) || String(err || '提交失败');
    if (/Could not find the function|schema cache|does not exist/i.test(text)) {
      return '表单暂时不可用，请从首页联系方式找店主。';
    }
    if (/缺少 Supabase 配置|客户端加载失败|客户端不可用|尚未加载/i.test(text)) {
      return '表单暂时不可用，请从首页联系方式找店主。';
    }
    return text;
  }

  function makeVisitorId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  function getVisitorId() {
    var key = 'dsh_intake_visitor';
    try {
      var saved = window.localStorage.getItem(key);
      if (saved && /^[A-Za-z0-9_-]{8,64}$/.test(saved)) return saved;
      var next = makeVisitorId();
      window.localStorage.setItem(key, next);
      return next;
    } catch (err) {
      if (!visitorMemory) visitorMemory = makeVisitorId();
      return visitorMemory;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(area);
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();

    if (!agree.checked) {
      setMessage('请先勾选同意《付款与服务说明》和《隐私政策》。', 'error');
      agree.focus();
      return;
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var data = new FormData(form);
    var payload = {
      p_game: String(data.get('game') || '').trim(),
      p_server: String(data.get('server') || '').trim(),
      p_nickname: String(data.get('nickname') || '').trim(),
      p_demand: String(data.get('demand') || '').trim(),
      p_contact: String(data.get('contact') || '').trim(),
      p_email: String(data.get('email') || '').trim(),
      p_contact_type: 'other',
      p_note: String(data.get('note') || '').trim(),
      p_visitor_id: getVisitorId(),
      p_honeypot: String(data.get('website') || '').trim()
    };

    if (payload.p_game.length < 1) {
      setMessage('请填写游戏名称。', 'error');
      return;
    }
    if (payload.p_demand.length < 5) {
      setMessage('需求说明至少写 5 个字，方便店主判断。', 'error');
      return;
    }
    if (payload.p_contact.length > 0 && payload.p_contact.length < 2) {
      setMessage('联系方式至少填 2 个字符；不填微信 / QQ 的话，请留下邮箱。', 'error');
      return;
    }
    if (payload.p_contact.length === 0 && payload.p_email.length === 0) {
      setMessage('请至少填写微信号 / QQ 号或邮箱，店主才能联系或提醒你。', 'error');
      return;
    }
    if (payload.p_email.length > 0 && !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(payload.p_email)) {
      setMessage('邮箱格式不正确，请检查一下。', 'error');
      return;
    }

    submit.disabled = true;
    submit.textContent = '提交中…';
    setMessage('');

    try {
      var client = await window.DSH_SUPABASE.getClient();
      var res = await client.rpc('submit_intake_request', payload);
      if (res.error) throw res.error;
      var out = res.data || {};
      if (!out.ok || !out.tracking_code) {
        throw new Error('提交没有返回查询码，请稍后再试');
      }

      codeEl.textContent = out.tracking_code;
      trackLink.href = 'track.html?code=' + encodeURIComponent(out.tracking_code);
      form.hidden = true;
      result.hidden = false;
      result.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      console.warn('提交免注册需求失败', err);
      setMessage(friendlyError(err), 'error');
    } finally {
      submit.disabled = false;
      submit.textContent = '提交需求';
    }
  });

  copyBtn.addEventListener('click', function () {
    var code = codeEl.textContent.trim();
    if (!code || code === '—') return;
    copyText(code).then(function () {
      var old = copyBtn.textContent;
      copyBtn.textContent = '已复制';
      window.setTimeout(function () { copyBtn.textContent = old; }, 1600);
    }).catch(function () {
      setMessage('复制失败，请手动选中查询码复制。', 'error');
    });
  });
})();
