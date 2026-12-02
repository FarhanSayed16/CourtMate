angular.module('courtmate').controller('OwnerCtrl', function (
  $scope,
  $q,
  AuthService,
  OwnerService,
  CourtService,
  ToastService
) {
  const toYMD = function (d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  $scope.user = AuthService.getUser;
  $scope.sportClass = CourtService.sportClass;
  $scope.courts = [];
  $scope.bookings = [];
  $scope.dateFilterObj = null;
  $scope.loading = true;
  $scope.loadingBookings = false;

  $scope.activeCourtsCount = function () {
    return $scope.courts.filter(function (c) {
      return c.isActive;
    }).length;
  };

  $scope.filterBookings = function () {
    $scope.loadingBookings = true;
    OwnerService.bookings(toYMD($scope.dateFilterObj))
      .then(function (list) {
        $scope.bookings = list;
      })
      .catch(function (err) {
        ToastService.error((err.data && err.data.message) || 'Could not filter bookings.');
      })
      .finally(function () {
        $scope.loadingBookings = false;
      });
  };

  $scope.clearDateFilter = function () {
    $scope.dateFilterObj = null;
    $scope.filterBookings();
  };

  $scope.deleteCourt = function (court) {
    ToastService.confirm({
      title: 'Delete Court',
      message: 'Delete "' + court.name + '" at ' + court.venueName + '? Past booking records will still keep snapshot details.',
      confirmText: 'Delete Court',
      btnClass: 'btn-danger'
    }).then(function (ok) {
      if (!ok) return;
      OwnerService.remove(court._id)
        .then(function () {
          $scope.courts = $scope.courts.filter(function (c) {
            return c._id !== court._id;
          });
          ToastService.success('Court deleted.');
        })
        .catch(function (err) {
          ToastService.error((err.data && err.data.message) || 'Could not delete court.');
        });
    });
  };

  // Refresh owner approval state before fetching dashboard resources.
  AuthService.refreshMe()
    .catch(function () {})
    .finally(function () {
      $q.all([OwnerService.courts(), OwnerService.bookings()])
        .then(function (results) {
          $scope.courts = results[0];
          $scope.bookings = results[1];
        })
        .catch(function () {
          ToastService.error('Could not load owner dashboard data.');
        })
        .finally(function () {
          $scope.loading = false;
        });
    });
});
