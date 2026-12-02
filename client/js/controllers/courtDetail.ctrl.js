angular.module('courtmate').controller('CourtDetailCtrl', function (
  $scope,
  $routeParams,
  $location,
  CourtService,
  BookingService,
  AuthService,
  ToastService
) {
  const toYMD = function (d) {
    const dt = d instanceof Date ? d : new Date();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  };

  $scope.today = toYMD(new Date());
  $scope.dateObj = new Date();
  $scope.selectedDate = $scope.today;
  $scope.court = null;
  $scope.slots = [];
  $scope.selectedSlot = null;
  $scope.loadingCourt = true;
  $scope.loadingSlots = false;
  $scope.bookingBusy = false;
  $scope.notFound = false;

  $scope.user = AuthService.getUser;
  $scope.sportClass = CourtService.sportClass;
  $scope.fallbackImage = CourtService.fallbackImage;

  $scope.loadSlots = function () {
    if (!$scope.court || !($scope.dateObj instanceof Date) || isNaN($scope.dateObj.getTime())) return;
    $scope.selectedDate = toYMD($scope.dateObj);
    $scope.loadingSlots = true;
    $scope.selectedSlot = null;

    CourtService.slots($scope.court._id, $scope.selectedDate)
      .then(function (data) {
        $scope.slots = data.slots || [];
      })
      .catch(function (err) {
        $scope.slots = [];
        ToastService.error((err.data && err.data.message) || 'Failed to load slots.');
      })
      .finally(function () {
        $scope.loadingSlots = false;
      });
  };

  $scope.selectSlot = function (slot) {
    if (!slot.available) return;
    $scope.selectedSlot = $scope.selectedSlot && $scope.selectedSlot.startTime === slot.startTime ? null : slot;
  };

  $scope.slotPrice = function () {
    if (!$scope.court) return 0;
    return Math.round(($scope.court.pricePerHour * $scope.court.slotDuration) / 60);
  };

  $scope.confirmBooking = function () {
    if (!$scope.selectedSlot) return;

    if (!AuthService.isLoggedIn()) {
      AuthService.setReturnUrl($location.url());
      ToastService.info('Please log in as a player to confirm your booking.');
      $location.path('/login');
      return;
    }

    const currentUser = AuthService.getUser();
    if (!currentUser || currentUser.role !== 'player') {
      ToastService.error('Only players can book courts.');
      return;
    }

    $scope.bookingBusy = true;
    BookingService.create({
      courtId: $scope.court._id,
      date: $scope.selectedDate,
      startTime: $scope.selectedSlot.startTime
    })
      .then(function () {
        ToastService.success('Booking confirmed!');
        $location.path('/player');
      })
      .catch(function (err) {
        ToastService.error((err.data && err.data.message) || 'Could not complete booking.');
        if (err.status === 409) {
          $scope.loadSlots();
        }
      })
      .finally(function () {
        $scope.bookingBusy = false;
      });
  };

  CourtService.get($routeParams.id)
    .then(function (court) {
      $scope.court = court;
      $scope.loadSlots();
    })
    .catch(function () {
      $scope.notFound = true;
    })
    .finally(function () {
      $scope.loadingCourt = false;
    });
});
