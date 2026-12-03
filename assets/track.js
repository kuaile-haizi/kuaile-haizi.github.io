/* ============================================================
   查询码进度查询
   依赖 assets/supabase-lazy.js + assets/supabase-config.js
   ============================================================ */
(function () {
  'use strict';

  var form = document.getElementById('trackForm');
  if (!form) return;

  var input = document.getElementById('trackCode');
  var submit = document.getElementById('trackSubmit');
  var msg = document.getElementById('trackMsg');
  var result = document.getElementById('trackResult');
  var gameEl = document.getElementById('trackGame');
  var titleEl = document.getElementById('trackTitle');
  var statusEl = document.getElementById('trackStatus');
  var hintEl = document.getElementById('trackHint');
  var timeline = document.getElementById('trackTimeline');
  var createdEl = document.getElementById('trackCreated');
  var updatedEl = document.getElementById('trackUpdated');

  var STATUS = {
    new: {
      label: '待认领',
      hint: '需求已提交，等待店主联系你确认价格和时间。'
    },
    contacted: {
      label: '已联系',
      hint: '店主已经联系你，正在确认细节。'
    },
    converted: {
      label: '已转正式单',
      hint: '已经转为正式订单，后续进度由店主跟进。'
    },
    closed: {
      label: '已关闭',
      hint: '这条需求已关闭；如果还需要，可以重新提交或联系店主。'
    }
  };

  if (!window.DSH_SUPABASE) {
    setMessage('查询服务暂时不可用，请从首页联系方式找店主。', 'error');
    submit.disabled = true;
    return;
  }

  function setMessage(text, type) {
    msg.textContent = text || '';
    msg.className = 'intake-msg' + (type ? ' is-' + type : '');
  }

  function friendlyError(err) {
    var text = (err && (err.message || err.details || err.hint)) || String(err || '查询失败');
    if (/Could not find the function|schema cache|does not exist/i.test(text)) {
      return '查询服务暂时不可用，请从首页联系方式找店主。';
    }
    if (/缺少 Supabase 配置|客户端加载失败|客户端不可用|尚未加载/i.test(text)) {
      return '查询服务暂时不可用，请从首页联系方式找店主。';
    }
    return text;
  }

  function formatTime(value) {
    if (!value) return '—';
    var date = new Date(value);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function render(data) {
    var status = STATUS[data.status] || STATUS.new;
    gameEl.textContent = '游戏：' + (data.game || '—');
    titleEl.textContent = status.label;
    statusEl.textContent = status.label;
    statusEl.className = 'track-status is-' + (data.status || 'new');
    hintEl.textContent = status.hint;

    var steps = Array.prototype.slice.call(timeline.querySelectorAll('[data-step]'));
    steps.forEach(function (step) {
      step.classList.remove('is-done', 'is-current');
    });

    if (data.status === 'closed') {
      var first = timeline.querySelector('[data-step="new"]');
      if (first) first.classList.add('is-done');
    } else {
      var order = ['new', 'contacted', 'converted'];
      var currentIndex = order.indexOf(data.status);
      if (currentIndex < 0) currentIndex = 0;
      order.forEach(function (key, index) {
        var step = timeline.querySelector('[data-step="' + key + '"]');
        if (!step) return;
        if (index < currentIndex) step.classList.add('is-done');
        if (index === currentIndex) step.classList.add('is-current');
      });
    }

    createdEl.textContent = formatTime(data.created_at);
    updatedEl.textContent = formatTime(data.updated_at);
    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function query(rawCode) {
    var code = String(rawCode || '').trim().toUpperCase();
    if (code.length < 6) {
      setMessage('请输入提交时生成的查询码。', 'error');
      input.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = '查询中…';
    setMessage('');
    result.hidden = true;

    try {
      var client = await window.DSH_SUPABASE.getClient();
      var res = await client.rpc('public_intake_status', { p_code: code });
      if (res.error) throw res.error;
      var data = res.data || {};
      if (!data.ok) {
        setMessage('没有找到这个查询码，请检查是否输错。', 'error');
        return;
      }
      render(data);
    } catch (err) {
      console.warn('查询进度失败', err);
      setMessage(friendlyError(err), 'error');
    } finally {
      submit.disabled = false;
      submit.textContent = '查询';
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    query(input.value);
  });

  var codeFromUrl = new URLSearchParams(window.location.search).get('code');
  if (codeFromUrl) {
    input.value = codeFromUrl.toUpperCase();
    query(codeFromUrl);
  }
})();
