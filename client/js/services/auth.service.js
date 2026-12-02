angular.module('courtmate').factory('AuthService', function ($http, $window, $location) {
  const TOKEN_KEY = 'cm_token';
  const USER_KEY = 'cm_user';
  const RETURN_KEY = 'cm_return_url';

  let cachedUser = null;
  try {
    cachedUser = JSON.parse($window.localStorage.getItem(USER_KEY) || 'null');
  } catch (e) {
    cachedUser = null;
  }

  const saveSession = function (data) {
    $window.localStorage.setItem(TOKEN_KEY, data.token);
    service.updateStoredUser(data.user);
  };

  const service = {
    login: function (cred) {
      return $http.post('/api/auth/login', cred).then(function (r) {
        saveSession(r.data.data);
        return r.data.data.user;
      });
    },
    register: function (payload) {
      return $http.post('/api/auth/register', payload).then(function (r) {
        saveSession(r.data.data);
        return r.data.data.user;
      });
    },
    refreshMe: function () {
      return $http.get('/api/auth/me').then(function (r) {
        service.updateStoredUser(r.data.data);
        return r.data.data;
      });
    },
    getProfile: function () {
      return $http.get('/api/profile').then(function (r) {
        return r.data.data;
      });
    },
    updateProfile: function (payload) {
      return $http.put('/api/profile', payload).then(function (r) {
        service.updateStoredUser(r.data.data);
        return r.data.data;
      });
    },
    clearSession: function () {
      cachedUser = null;
      $window.localStorage.removeItem(TOKEN_KEY);
      $window.localStorage.removeItem(USER_KEY);
    },
    logout: function () {
      service.clearSession();
      $window.sessionStorage.removeItem(RETURN_KEY);
      $location.path('/login');
    },
    getUser: function () {
      return cachedUser;
    },
    updateStoredUser: function (user) {
      cachedUser = user || null;
      $window.localStorage.setItem(USER_KEY, JSON.stringify(cachedUser));
    },
    isLoggedIn: function () {
      return !!$window.localStorage.getItem(TOKEN_KEY);
    },
    homePath: function (user) {
      if (!user) return '/';
      return { player: '/player', owner: '/owner', admin: '/admin' }[user.role] || '/';
    },
    setReturnUrl: function (url) {
      if (url && url !== '/login' && url !== '/register') {
        $window.sessionStorage.setItem(RETURN_KEY, url);
      }
    },
    consumeReturnUrl: function () {
      const url = $window.sessionStorage.getItem(RETURN_KEY);
      $window.sessionStorage.removeItem(RETURN_KEY);
      return url;
    }
  };

  return service;
});
