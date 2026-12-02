angular.module('courtmate').factory('CourtService', function ($http) {
  const SPORTS = ['Badminton', 'Tennis', 'Football', 'Cricket', 'Basketball', 'Table Tennis', 'Squash', 'Other'];
  const FALLBACK_IMAGE =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#15803d"/>' +
        '</linearGradient></defs>' +
        '<rect width="800" height="450" fill="url(#g)"/>' +
        '<rect x="60" y="55" width="680" height="340" rx="12" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="4"/>' +
        '<line x1="400" y1="55" x2="400" y2="395" stroke="rgba(255,255,255,0.22)" stroke-width="4"/>' +
        '<circle cx="400" cy="225" r="56" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="4"/>' +
        '<text x="400" y="236" text-anchor="middle" fill="#dcfce7" font-family="sans-serif" font-size="30" font-weight="bold">CourtMate</text>' +
      '</svg>'
    );

  return {
    sports: SPORTS,
    fallbackImage: FALLBACK_IMAGE,
    sportClass: function (sport) {
      return 'sport-' + String(sport || 'other').toLowerCase().replace(/\s+/g, '-');
    },
    list: function (params) {
      return $http.get('/api/courts', { params: params || {} }).then(function (r) {
        return r.data.data;
      });
    },
    cities: function () {
      return $http.get('/api/courts/cities').then(function (r) {
        return r.data.data;
      });
    },
    get: function (id) {
      return $http.get('/api/courts/' + id).then(function (r) {
        return r.data.data;
      });
    },
    slots: function (id, date) {
      return $http.get('/api/courts/' + id + '/slots', { params: { date: date } }).then(function (r) {
        return r.data.data;
      });
    }
  };
})
.directive('cmFallback', function (CourtService) {
  return {
    restrict: 'A',
    link: function (scope, element) {
      element.on('error', function () {
        if (element.attr('src') !== CourtService.fallbackImage) {
          element.attr('src', CourtService.fallbackImage);
        }
      });
    }
  };
});
