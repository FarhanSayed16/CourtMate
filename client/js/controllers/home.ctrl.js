angular.module('courtmate').controller('HomeCtrl', function ($scope, $location, CourtService) {
  $scope.sports = CourtService.sports;
  $scope.sportClass = CourtService.sportClass;
  $scope.fallbackImage = CourtService.fallbackImage;
  $scope.search = { q: '', sport: '' };
  $scope.courts = [];
  $scope.loading = true;

  CourtService.list()
    .then(function (list) {
      $scope.courts = list.slice(0, 6);
    })
    .finally(function () {
      $scope.loading = false;
    });

  $scope.goSearch = function () {
    const params = {};
    if ($scope.search.q) params.q = $scope.search.q;
    if ($scope.search.sport) params.sport = $scope.search.sport;
    $location.path('/courts').search(params);
  };
});
