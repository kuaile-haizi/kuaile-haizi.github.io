/* 首页催更统计：
   - 匿名点击记录为全站统计
   - 老板在 messages.html 登录后，同一浏览器会保留 Supabase 会话，
     首页点击会自动归属到这个老板账号
   - 某个老板累计到 30 次时，通知店主（每个老板只发一封） */
(function () {
  'use strict';

  var cfg = window.SUPABASE_CONFIG || {};
  if (!cfg.url || !cfg.anonKey) return;

  var client = null;

  function withClient() {
    if (client) return Promise.resolve(client);
    if (window.DSH_SUPABASE) {
      return window.DSH_SUPABASE.getClient().then(function (supabaseClient) {
        client = supabaseClient;
        return client;
      });
    }
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      client = window.supabase.createClient(cfg.url, cfg.anonKey);
      return Promise.resolve(client);
    }
    return Promise.reject(new Error('Supabase 尚未加载'));
  }

  var visitorId = '';
  try {
    visitorId = window.localStorage.getItem('whip.visitor') || '';
    if (!visitorId) {
      visitorId = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'v-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
      window.localStorage.setItem('whip.visitor', visitorId);
    }
  } catch (err) {
    visitorId = 'v-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
  }

  var notifyBusy = false;

  function notifyMilestone() {
    if (notifyBusy) return;
    notifyBusy = true;

    try {
      client.functions.invoke('notify-urge-milestone', { body: {} }).then(
        function (res) {
          if (res && res.error) {
            console.warn('催更提醒邮件发送失败，下次点击会重试', res.error);
          } else if (res && res.data && res.data.error) {
            console.warn('催更提醒邮件发送失败，下次点击会重试', res.data.error);
          }
        },
        function (err) {
          console.warn('催更提醒邮件发送失败，下次点击会重试', err);
        }
      ).then(function () {
        notifyBusy = false;
      }, function () {
        notifyBusy = false;
      });
    } catch (err) {
      notifyBusy = false;
    }
  }

  function record() {
    withClient().then(function (supabaseClient) {
      return supabaseClient.auth.getSession().then(function () {
        return supabaseClient.rpc('record_urges', { p_visitor: visitorId, p_count: 1 });
      }).then(
        function (res) {
          if (!res || res.error) {
            if (res && res.error) console.warn('记录催更失败', res.error);
            return;
          }
          var data = res.data || {};
          if (data.should_notify) notifyMilestone();
        },
        function (err) {
          console.warn('记录催更失败', err);
        }
      );
    }).catch(function (err) {
      console.warn('记录催更失败', err);
    });
  }

  window.addEventListener('whip:hit', record);
})();
