<?php

namespace App\Providers;

use App\Support\BroadcastMailSettings;
use Illuminate\Queue\Events\JobProcessing;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Queue::before(function (JobProcessing $event): void {
            if (str_contains($event->job->resolveName(), 'SendQueuedMailable')) {
                app(BroadcastMailSettings::class)->apply();
            }
        });
    }
}
