angular
  .module('courtmate', ['ngRoute'])

  .config(function ($routeProvider, $httpProvider) {
    $routeProvider
      .when('/', { templateUrl: 'views/home.html', controller: 'HomeCtrl' })
      .when('/login', { templateUrl: 'views/login.html', controller: 'AuthCtrl', guestOnly: true })
      .when('/register', { templateUrl: 'views/register.html', controller: 'AuthCtrl', guestOnly: true })
      .when('/courts', { templateUrl: 'views/courts.html', controller: 'CourtsCtrl' })
      .when('/courts/:id', { templateUrl: 'views/court-detail.html', controller: 'CourtDetailCtrl' })
      .when('/player', { templateUrl: 'views/player-dashboard.html', controller: 'PlayerCtrl', roles: ['player'] })
      .when('/owner', { templateUrl: 'views/owner-dashboard.html', controller: 'OwnerCtrl', roles: ['owner'] })
      .when('/owner/courts/new', { templateUrl: 'views/court-form.html', controller: 'CourtFormCtrl', roles: ['owner'] })
      .when('/owner/courts/:id/edit', { templateUrl: 'views/court-form.html', controller: 'CourtFormCtrl', roles: ['owner'] })
      .when('/admin', { templateUrl: 'views/admin-dashboard.html', controller: 'AdminCtrl', roles: ['admin'] })
      .when('/profile', { templateUrl: 'views/profile.html', controller: 'ProfileCtrl', roles: ['player', 'owner', 'admin'] })
      .otherwise({ templateUrl: 'views/404.html' });

    $httpProvider.interceptors.push('authInterceptor');
  })

  .factory('authInterceptor', function ($q, $window, $location, $injector) {
    return {
      request: function (config) {
        if (config.url && config.url.indexOf('/api/') === 0) {
          const token = $window.localStorage.getItem('cm_token');
          if (token) {
            config.headers.Authorization = 'Bearer ' + token;
          }
        }
        return config;
      },
      responseError: function (rej) {
        const reqUrl = (rej.config && rej.config.url) || '';
        const isAuthAttempt = reqUrl.indexOf('/api/auth/login') === 0 || reqUrl.indexOf('/api/auth/register') === 0;

        if (rej.status === 401 && !isAuthAttempt) {
          $window.localStorage.removeItem('cm_token');
          $window.localStorage.removeItem('cm_user');
          $injector.get('ToastService').error('Session expired. Please log in again.');
          $location.path('/login');
        } else if (rej.status === 403 && rej.data && rej.data.message === 'Account blocked' && !isAuthAttempt) {
          $window.localStorage.removeItem('cm_token');
          $window.localStorage.removeItem('cm_user');
          $injector.get('ToastService').error('Your account has been blocked by admin.');
          $location.path('/login');
        }
        return $q.reject(rej);
      }
    };
  })

  .run(function ($rootScope, $location, $window, AuthService) {
    // Sync user status (e.g., pending -> active owner approval) whenever app loads with a token.
    if (AuthService.isLoggedIn()) {
      AuthService.refreshMe().catch(function () {});
    }

    $rootScope.$on('$routeChangeStart', function (e, next) {
      const route = next && next.$$route;
      if (!route) return;

      const user = AuthService.getUser();
      if (route.guestOnly && user) {
        e.preventDefault();
        $location.path(AuthService.homePath(user));
        return;
      }

      if (route.roles) {
        if (!user) {
          e.preventDefault();
          AuthService.setReturnUrl($location.url());
          $location.path('/login');
        } else if (!route.roles.includes(user.role)) {
          e.preventDefault();
          $location.path(AuthService.homePath(user));
        }
      }
    });

    $rootScope.$on('$routeChangeSuccess', function () {
      $rootScope.currentPath = $location.path();
      $window.scrollTo(0, 0);
    });
  });
