angular.module('courtmate').factory('BookingService', function ($http) {
  return {
    create: function (body) {
      return $http.post('/api/bookings', body).then(function (r) {
        return r.data.data;
      });
    },
    mine: function () {
      return $http.get('/api/bookings/my').then(function (r) {
        return r.data.data;
      });
    },
    cancel: function (id) {
      return $http.patch('/api/bookings/' + id + '/cancel').then(function (r) {
        return r.data.data;
      });
    }
  };
});
