angular.module('courtmate').controller('CourtFormCtrl', function (
  $scope,
  $routeParams,
  $location,
  AuthService,
  OwnerService,
  CourtService,
  ToastService
) {
  $scope.isEdit = !!$routeParams.id;
  $scope.user = AuthService.getUser;
  $scope.sports = CourtService.sports;
  $scope.durations = [30, 60, 90, 120];
  $scope.timeOptions = [];
  for (let m = 5 * 60; m <= 23 * 60 + 30; m += 30) {
    $scope.timeOptions.push(
      String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
    );
  }
  $scope.commonAmenities = [
    'Parking',
    'Floodlights',
    'Drinking Water',
    'Changing Room',
    'Washrooms',
    'Equipment Rental',
    'First Aid'
  ];
  $scope.fallbackImage = CourtService.fallbackImage;
  $scope.loading = $scope.isEdit;
  $scope.saving = false;
  $scope.error = '';

  $scope.form = {
    name: '',
    sport: 'Badminton',
    venueName: '',
    address: '',
    city: '',
    description: '',
    amenities: [],
    customAmenities: '',
    image: '',
    pricePerHour: 600,
    openTime: '06:00',
    closeTime: '22:00',
    slotDuration: 60
  };

  $scope.toggleAmenity = function (item) {
    const idx = $scope.form.amenities.indexOf(item);
    if (idx >= 0) {
      $scope.form.amenities.splice(idx, 1);
    } else {
      $scope.form.amenities.push(item);
    }
  };

  $scope.preview = { valid: true, message: '' };

  $scope.updatePreview = function () {
    const rx = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!rx.test($scope.form.openTime || '') || !rx.test($scope.form.closeTime || '')) {
      $scope.preview = { valid: false, message: 'Enter valid 24-hour times (HH:mm).' };
      return $scope.preview;
    }
    const toMin = function (t) {
      const parts = t.split(':').map(Number);
      return parts[0] * 60 + parts[1];
    };
    const open = toMin($scope.form.openTime);
    const close = toMin($scope.form.closeTime);
    const dur = Number($scope.form.slotDuration) || 60;
    if (close <= open) {
      $scope.preview = { valid: false, message: 'Closing time must be after opening time.' };
      return $scope.preview;
    }
    const count = Math.floor((close - open) / dur);
    if (count < 1) {
      $scope.preview = { valid: false, message: 'Operating hours must fit at least one slot.' };
      return $scope.preview;
    }
    const firstEndMin = open + dur;
    const firstEnd = String(Math.floor(firstEndMin / 60)).padStart(2, '0') + ':' + String(firstEndMin % 60).padStart(2, '0');
    $scope.preview = {
      valid: true,
      message: 'Generates ' + count + ' daily slots (first slot ' + $scope.form.openTime + ' - ' + firstEnd + ').'
    };
    return $scope.preview;
  };

  $scope.updatePreview();

  $scope.submit = function () {
    $scope.error = '';
    const preview = $scope.updatePreview();
    if (!preview.valid) {
      $scope.error = preview.message;
      return;
    }

    const customList = ($scope.form.customAmenities || '')
      .split(',')
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    const mergedAmenities = Array.from(new Set($scope.form.amenities.concat(customList)));

    const payload = {
      name: $scope.form.name,
      sport: $scope.form.sport,
      venueName: $scope.form.venueName,
      address: $scope.form.address,
      city: $scope.form.city,
      description: $scope.form.description,
      amenities: mergedAmenities,
      image: $scope.form.image,
      pricePerHour: Number($scope.form.pricePerHour),
      openTime: $scope.form.openTime,
      closeTime: $scope.form.closeTime,
      slotDuration: Number($scope.form.slotDuration)
    };

    $scope.saving = true;
    const req = $scope.isEdit
      ? OwnerService.update($routeParams.id, payload)
      : OwnerService.create(payload);

    req
      .then(function () {
        ToastService.success($scope.isEdit ? 'Court updated!' : 'Court created!');
        $location.path('/owner');
      })
      .catch(function (err) {
        $scope.error = (err.data && err.data.message) || 'Could not save court.';
      })
      .finally(function () {
        $scope.saving = false;
      });
  };

  AuthService.refreshMe().catch(function () {});

  if ($scope.isEdit) {
    OwnerService.courts()
      .then(function (list) {
        const match = list.find(function (c) {
          return c._id === $routeParams.id;
        });
        if (!match) {
          ToastService.error('Court not found.');
          $location.path('/owner');
          return;
        }
        const existingAmenities = match.amenities || [];
        $scope.form = {
          name: match.name || '',
          sport: match.sport || 'Badminton',
          venueName: match.venueName || '',
          address: match.address || '',
          city: match.city || '',
          description: match.description || '',
          amenities: existingAmenities.filter(function (a) {
            return $scope.commonAmenities.includes(a);
          }),
          customAmenities: existingAmenities
            .filter(function (a) {
              return !$scope.commonAmenities.includes(a);
            })
            .join(', '),
          image: match.image || '',
          pricePerHour: match.pricePerHour,
          openTime: match.openTime || '06:00',
          closeTime: match.closeTime || '22:00',
          slotDuration: match.slotDuration || 60
        };
        $scope.updatePreview();
      })
      .catch(function () {
        ToastService.error('Failed to load court details.');
        $location.path('/owner');
      })
      .finally(function () {
        $scope.loading = false;
      });
  }
});
