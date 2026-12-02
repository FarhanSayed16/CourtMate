angular.module('courtmate').controller('NavCtrl', function ($scope, $location, AuthService, ToastService) {
  $scope.user = AuthService.getUser;
  $scope.homePath = function () {
    return AuthService.homePath(AuthService.getUser());
  };

  $scope.isActive = function (prefix) {
    const path = $location.path();
    if (prefix === '/') return path === '/';
    return path === prefix || path.indexOf(prefix + '/') === 0;
  };

  $scope.closeNav = function () {
    const navEl = document.getElementById('cmNavMenu');
    if (navEl && navEl.classList.contains('show')) {
      bootstrap.Collapse.getOrCreateInstance(navEl).hide();
    }
  };

  $scope.logout = function () {
    $scope.closeNav();
    AuthService.logout();
    ToastService.info('Logged out successfully.');
  };
});
