<?php

test('endpoint /api/health membalas JSON status service', function () {
    $response = $this->getJson('/api/health');

    $response->assertOk()
        ->assertJsonPath('service', 'core-service')
        ->assertJsonStructure(['service', 'status', 'checks' => ['database', 'storage'], 'time']);
});

test('root / membalas JSON, bukan halaman Inertia', function () {
    $this->getJson('/')->assertOk()->assertJsonPath('service', 'core-service');
});
