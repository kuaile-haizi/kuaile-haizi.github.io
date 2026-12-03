/* ============================================================
   Supabase 按需加载
   - 首页首屏不再同步加载 221KB 的 vendor/supabase.js
   - 留言墙接近视口 / 第一次催更时再加载
   ============================================================ */
(function () {
  'use strict';

  var client = null;
  var loading = null;

  function loadScript() {
    return new Promise(function (resolve, reject) {
      if (window.supabase && typeof window.supabase.createClient === 'function') {
        resolve();
        return;
      }
      var script = document.createElement('script');
      script.src = 'vendor/supabase.js';
      script.async = true;
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error('Supabase 客户端加载失败')); };
      document.head.appendChild(script);
    });
  }

  function getClient() {
    if (client) return Promise.resolve(client);
    if (loading) return loading;

    var cfg = window.SUPABASE_CONFIG || {};
    if (!cfg.url || !cfg.anonKey) {
      return Promise.reject(new Error('缺少 Supabase 配置'));
    }

    loading = loadScript().then(function () {
      if (!window.supabase || typeof window.supabase.createClient !== 'function') {
        throw new Error('Supabase 客户端不可用');
      }
      client = window.supabase.createClient(cfg.url, cfg.anonKey);
      return client;
    }).catch(function (err) {
      loading = null;
      throw err;
    });

    return loading;
  }

  window.DSH_SUPABASE = {
    getClient: getClient
  };
})();
