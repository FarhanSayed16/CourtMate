angular.module('courtmate').controller('PlayerCtrl', function ($scope, BookingService, CourtService, ToastService) {
  $scope.bookings = [];
  $scope.loading = true;
  $scope.tab = 'upcoming';
  $scope.sportClass = CourtService.sportClass;

  $scope.isUpcoming = function (b) {
    if (b.status !== 'confirmed') return false;
    return new Date(b.date + 'T' + b.startTime + ':00') > new Date();
  };

  $scope.counts = function () {
    let upcoming = 0;
    let cancelled = 0;
    $scope.bookings.forEach(function (b) {
      if ($scope.isUpcoming(b)) upcoming += 1;
      if (b.status === 'cancelled') cancelled += 1;
    });
    return { total: $scope.bookings.length, upcoming: upcoming, cancelled: cancelled };
  };

  $scope.filteredBookings = function () {
    if ($scope.tab === 'upcoming') {
      return $scope.bookings.filter($scope.isUpcoming);
    }
    if ($scope.tab === 'past') {
      return $scope.bookings.filter(function (b) {
        return !$scope.isUpcoming(b);
      });
    }
    return $scope.bookings;
  };

  $scope.cancelBooking = function (booking) {
    ToastService.confirm({
      title: 'Cancel Booking',
      message: 'Cancel ' + booking.courtName + ' on ' + booking.date + ' (' + booking.startTime + ' - ' + booking.endTime + ')?',
      confirmText: 'Yes, Cancel Booking',
      btnClass: 'btn-danger'
    }).then(function (ok) {
      if (!ok) return;
      BookingService.cancel(booking._id)
        .then(function (updated) {
          booking.status = updated.status;
          ToastService.success('Booking cancelled. Slot is now open again.');
        })
        .catch(function (err) {
          ToastService.error((err.data && err.data.message) || 'Could not cancel booking.');
        });
    });
  };

  BookingService.mine()
    .then(function (list) {
      $scope.bookings = list;
    })
    .catch(function () {
      ToastService.error('Could not load your bookings.');
    })
    .finally(function () {
      $scope.loading = false;
    });
});
