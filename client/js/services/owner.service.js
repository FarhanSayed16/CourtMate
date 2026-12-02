angular.module('courtmate').factory('OwnerService', function ($http) {
  return {
    courts: function () {
      return $http.get('/api/owner/courts').then(function (r) {
        return r.data.data;
      });
    },
    create: function (body) {
      return $http.post('/api/owner/courts', body).then(function (r) {
        return r.data.data;
      });
    },
    update: function (id, body) {
      return $http.put('/api/owner/courts/' + id, body).then(function (r) {
        return r.data.data;
      });
    },
    remove: function (id) {
      return $http.delete('/api/owner/courts/' + id).then(function (r) {
        return r.data.data;
      });
    },
    bookings: function (date) {
      const config = date ? { params: { date: date } } : {};
      return $http.get('/api/owner/bookings', config).then(function (r) {
        return r.data.data;
      });
    }
  };
});
