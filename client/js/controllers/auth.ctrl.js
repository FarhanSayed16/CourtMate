angular.module('courtmate').controller('AuthCtrl', function ($scope, $location, AuthService, ToastService) {
  const qs = $location.search();
  $scope.form = {
    name: '',
    email: '',
    phone: '',
    password: '',
    role: qs.role === 'owner' ? 'owner' : 'player'
  };
  $scope.showPassword = false;
  $scope.loading = false;
  $scope.error = '';

  $scope.setRole = function (role) {
    $scope.form.role = role;
  };

  const redirectAfterAuth = function (user) {
    const returnUrl = AuthService.consumeReturnUrl();
    if (returnUrl) {
      $location.url(returnUrl);
    } else {
      $location.path(AuthService.homePath(user));
    }
  };

  $scope.submitLogin = function () {
    $scope.error = '';
    if (!$scope.form.email || !$scope.form.password) {
      $scope.error = 'Please enter both email and password.';
      return;
    }

    $scope.loading = true;
    AuthService.login({ email: $scope.form.email, password: $scope.form.password })
      .then(function (user) {
        ToastService.success('Welcome back, ' + user.name + '!');
        redirectAfterAuth(user);
      })
      .catch(function (err) {
        $scope.error = (err.data && err.data.message) || 'Login failed. Please try again.';
      })
      .finally(function () {
        $scope.loading = false;
      });
  };

  $scope.submitRegister = function () {
    $scope.error = '';
    if (!$scope.form.name || !$scope.form.email || !$scope.form.password || $scope.form.password.length < 6) {
      $scope.error = 'Name, valid email, and a 6+ character password are required.';
      return;
    }

    $scope.loading = true;
    AuthService.register($scope.form)
      .then(function (user) {
        if (user.role === 'owner' && user.status === 'pending') {
          ToastService.info('Account created! Admin approval is required before listing courts.');
        } else {
          ToastService.success('Account created! Ready to book courts.');
        }
        redirectAfterAuth(user);
      })
      .catch(function (err) {
        $scope.error = (err.data && err.data.message) || 'Registration failed.';
      })
      .finally(function () {
        $scope.loading = false;
      });
  };
});
