angular.module('courtmate').controller('ProfileCtrl', function ($scope, AuthService, ToastService) {
  $scope.profile = null;
  $scope.form = { name: '', phone: '' };
  $scope.loading = true;
  $scope.saving = false;
  $scope.error = '';

  $scope.initials = function () {
    const name = ($scope.profile && $scope.profile.name) || '';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'U';
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  $scope.save = function () {
    $scope.error = '';
    if (!$scope.form.name || !$scope.form.name.trim()) {
      $scope.error = 'Name is required.';
      return;
    }

    $scope.saving = true;
    AuthService.updateProfile({ name: $scope.form.name.trim(), phone: ($scope.form.phone || '').trim() })
      .then(function (updated) {
        $scope.profile = updated;
        $scope.form = { name: updated.name, phone: updated.phone || '' };
        ToastService.success('Profile updated!');
      })
      .catch(function (err) {
        $scope.error = (err.data && err.data.message) || 'Could not save profile.';
      })
      .finally(function () {
        $scope.saving = false;
      });
  };

  AuthService.getProfile()
    .then(function (u) {
      $scope.profile = u;
      $scope.form = { name: u.name || '', phone: u.phone || '' };
    })
    .catch(function () {
      ToastService.error('Could not load profile.');
    })
    .finally(function () {
      $scope.loading = false;
    });
});
