angular.module('courtmate').factory('AdminService', function ($http) {
  return {
    users: function (params) {
      return $http.get('/api/admin/users', { params: params || {} }).then(function (r) {
        return r.data.data;
      });
    },
    approve: function (id) {
      return $http.patch('/api/admin/users/' + id + '/approve').then(function (r) {
        return r.data.data;
      });
    },
    block: function (id) {
      return $http.patch('/api/admin/users/' + id + '/block').then(function (r) {
        return r.data.data;
      });
    },
    courts: function () {
      return $http.get('/api/admin/courts').then(function (r) {
        return r.data.data;
      });
    },
    toggleCourt: function (id) {
      return $http.patch('/api/admin/courts/' + id + '/toggle').then(function (r) {
        return r.data.data;
      });
    },
    stats: function () {
      return $http.get('/api/admin/stats').then(function (r) {
        return r.data.data;
      });
    }
  };
});
