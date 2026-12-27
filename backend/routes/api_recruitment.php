<?php

use App\Http\Controllers\OfferingLetterController;
use App\Http\Controllers\PaklaringController;
use App\Http\Controllers\RecruitmentApplicantController;
use App\Http\Controllers\RecruitmentVacancyController;
use Illuminate\Support\Facades\Route;

// Endpoint publik untuk portal karier pada subdomain terpisah.
Route::prefix('public/recruitment')->middleware('throttle:10,1')->group(function () {
    Route::get('/vacancies', [RecruitmentApplicantController::class, 'publicVacancies']);
    Route::post('/applications', [RecruitmentApplicantController::class, 'publicApply']);
    Route::post('/application-status', [RecruitmentApplicantController::class, 'publicStatus']);
    Route::post('/offering-response', [OfferingLetterController::class, 'respond']);
});

// Endpoint internal HCM.
Route::middleware(['auth:sanctum', 'active.user', 'page.permission', 'role:admin,hrd'])->group(function () {
    Route::get('/recruitment-vacancies', [RecruitmentVacancyController::class, 'index']);
    Route::post('/recruitment-vacancies', [RecruitmentVacancyController::class, 'store']);
    Route::put('/recruitment-vacancies/{vacancy}', [RecruitmentVacancyController::class, 'update']);

    Route::get('/recruitment-applicants', [RecruitmentApplicantController::class, 'index']);
    Route::get('/recruitment-applicants/import-template', [RecruitmentApplicantController::class, 'importTemplate']);
    Route::post('/recruitment-applicants/import', [RecruitmentApplicantController::class, 'import']);
    Route::post('/recruitment-applicants', [RecruitmentApplicantController::class, 'store']);
    Route::put('/recruitment-applicants/{applicant}/stage', [RecruitmentApplicantController::class, 'updateStage']);

    Route::get('/applicant-documents/{document}/view', [RecruitmentApplicantController::class, 'viewDocument']);
    Route::get('/applicant-documents/{document}/download', [RecruitmentApplicantController::class, 'downloadDocument']);

    Route::get('/applicant-profile-documents/{document}/view', [RecruitmentApplicantController::class, 'viewProfileDocument']);
    Route::get('/applicant-profile-documents/{document}/download', [RecruitmentApplicantController::class, 'downloadProfileDocument']);
    Route::get('/applicant-photos/{account}/view', [RecruitmentApplicantController::class, 'viewPhoto']);

    Route::get('/offering-letters', [OfferingLetterController::class, 'index']);
    Route::post('/offering-letters', [OfferingLetterController::class, 'store']);
    Route::put('/offering-letters/{offeringLetter}', [OfferingLetterController::class, 'update']);
    Route::post('/offering-letters/{offeringLetter}/send', [OfferingLetterController::class, 'send']);
    Route::delete('/offering-letters/{offeringLetter}', [OfferingLetterController::class, 'destroy']);
    Route::get('/offering-letters/{offeringLetter}/document', [OfferingLetterController::class, 'document']);
    Route::get('/paklarings', [PaklaringController::class, 'index']);
    Route::post('/paklarings', [PaklaringController::class, 'store']);
    Route::put('/paklarings/{paklaring}/send', [PaklaringController::class, 'send']);
    Route::delete('/paklarings/{paklaring}', [PaklaringController::class, 'destroy']);
    Route::get('/paklarings/{paklaring}/document', [PaklaringController::class, 'document']);
});


// Akun dan layanan khusus pelamar portal karier.
// Middleware memastikan token Sanctum berasal dari ApplicantAccount,
// bukan sesi atau token pengguna internal HCM.
Route::prefix('public/recruitment')->middleware('throttle:10,1')->group(function () {
    Route::post('/register', [\App\Http\Controllers\ApplicantPortalController::class, 'register']);
    Route::post('/login', [\App\Http\Controllers\ApplicantPortalController::class, 'login']);
});

// Batas lebih longgar untuk akun yang sudah login (browsing profil/lamaran).
Route::prefix('public/recruitment')->middleware(['throttle:120,1', \App\Http\Middleware\EnsureApplicantAccount::class])->group(function () {
    Route::post('/logout', [\App\Http\Controllers\ApplicantPortalController::class, 'logout']);
    Route::get('/me', [\App\Http\Controllers\ApplicantPortalController::class, 'me']);
    Route::get('/profile', [\App\Http\Controllers\ApplicantPortalController::class, 'profile']);
    Route::put('/profile', [\App\Http\Controllers\ApplicantPortalController::class, 'updateProfile']);
    Route::get('/profile/cv', [\App\Http\Controllers\ApplicantPortalController::class, 'downloadCv']);
    Route::get('/profile/photo', [\App\Http\Controllers\ApplicantPortalController::class, 'profilePhoto']);
    Route::get('/profile/documents/{document}', [\App\Http\Controllers\ApplicantPortalController::class, 'profileDocument']);
    Route::get('/applications/mine', [\App\Http\Controllers\ApplicantPortalController::class, 'applications']);
    Route::post('/applications', [\App\Http\Controllers\ApplicantPortalController::class, 'apply']);
    Route::post('/applications/offering-response', [OfferingLetterController::class, 'respondAccount']);
    Route::get('/applications/offering-document', [OfferingLetterController::class, 'documentAccount']);
    Route::get('/applications/paklaring', [PaklaringController::class, 'accountIndex']);
    Route::get('/applications/paklaring-document', [PaklaringController::class, 'accountDocument']);
});
