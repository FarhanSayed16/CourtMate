angular.module('courtmate').controller('CourtsCtrl', function ($scope, $location, CourtService, ToastService) {
  const qs = $location.search();
  $scope.sports = CourtService.sports;
  $scope.sportClass = CourtService.sportClass;
  $scope.fallbackImage = CourtService.fallbackImage;
  $scope.cities = [];
  $scope.courts = [];
  $scope.loading = true;

  $scope.filters = {
    q: qs.q || '',
    sport: qs.sport || '',
    city: qs.city || '',
    maxPrice: qs.maxPrice || ''
  };

  $scope.hasFilters = function () {
    return !!($scope.filters.q || $scope.filters.sport || $scope.filters.city || $scope.filters.maxPrice);
  };

  $scope.loadCourts = function () {
    $scope.loading = true;
    const params = {};
    if ($scope.filters.q) params.q = $scope.filters.q;
    if ($scope.filters.sport) params.sport = $scope.filters.sport;
    if ($scope.filters.city) params.city = $scope.filters.city;
    if ($scope.filters.maxPrice) params.maxPrice = $scope.filters.maxPrice;

    CourtService.list(params)
      .then(function (list) {
        $scope.courts = list;
      })
      .catch(function () {
        ToastService.error('Could not load courts right now.');
      })
      .finally(function () {
        $scope.loading = false;
      });
  };

  $scope.clearFilters = function () {
    $scope.filters = { q: '', sport: '', city: '', maxPrice: '' };
    $location.search({});
    $scope.loadCourts();
  };

  CourtService.cities().then(function (list) {
    $scope.cities = list;
  });

  $scope.loadCourts();
});
