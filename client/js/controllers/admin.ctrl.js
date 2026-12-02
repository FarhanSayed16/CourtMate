angular.module('courtmate').controller('AdminCtrl', function ($scope, $q, AdminService, CourtService, ToastService) {
  $scope.tab = 'users';
  $scope.stats = { players: 0, owners: 0, pendingOwners: 0, courts: 0, bookings: 0 };
  $scope.users = [];
  $scope.courts = [];
  $scope.userFilters = { role: '', status: '' };
  $scope.loading = true;
  $scope.sportClass = CourtService.sportClass;

  const refreshStats = function () {
    AdminService.stats().then(function (s) {
      $scope.stats = s;
    });
  };

  $scope.loadUsers = function () {
    const params = {};
    if ($scope.userFilters.role) params.role = $scope.userFilters.role;
    if ($scope.userFilters.status) params.status = $scope.userFilters.status;

    AdminService.users(params)
      .then(function (list) {
        $scope.users = list;
      })
      .catch(function () {
        ToastService.error('Failed to load users.');
      });
  };

  $scope.approveOwner = function (user) {
    AdminService.approve(user._id)
      .then(function (updated) {
        user.status = updated.status;
        refreshStats();
        ToastService.success(user.name + ' approved as active owner.');
      })
      .catch(function (err) {
        ToastService.error((err.data && err.data.message) || 'Approval failed.');
      });
  };

  $scope.toggleBlock = function (user) {
    const blocking = user.status !== 'blocked';
    ToastService.confirm({
      title: blocking ? 'Block User' : 'Unblock User',
      message: blocking
        ? 'Block ' + user.name + '? They will immediately lose access and cannot log in.'
        : 'Unblock ' + user.name + '?' + (user.role === 'owner' ? ' Unblocked owners return to pending status until re-approved.' : ''),
      confirmText: blocking ? 'Block User' : 'Unblock User',
      btnClass: blocking ? 'btn-danger' : 'btn-primary'
    }).then(function (ok) {
      if (!ok) return;
      AdminService.block(user._id)
        .then(function (updated) {
          user.status = updated.status;
          refreshStats();
          ToastService.success(blocking ? 'User blocked.' : 'User unblocked.');
        })
        .catch(function (err) {
          ToastService.error((err.data && err.data.message) || 'Action failed.');
        });
    });
  };

  $scope.toggleCourt = function (court) {
    AdminService.toggleCourt(court._id)
      .then(function (updated) {
        court.isActive = updated.isActive;
        ToastService.success(court.name + ' is now ' + (updated.isActive ? 'enabled' : 'disabled') + '.');
      })
      .catch(function (err) {
        ToastService.error((err.data && err.data.message) || 'Could not update court.');
      });
  };

  $q.all([AdminService.stats(), AdminService.users(), AdminService.courts()])
    .then(function (results) {
      $scope.stats = results[0];
      $scope.users = results[1];
      $scope.courts = results[2];
    })
    .catch(function () {
      ToastService.error('Failed to load admin console data.');
    })
    .finally(function () {
      $scope.loading = false;
    });
});
