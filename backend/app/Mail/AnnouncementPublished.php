<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;

class AnnouncementPublished extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public string $htmlContent;

    public function __construct(
        public string $number,
        public string $title,
        public string $category,
        public string $content,
    ) {
        $this->htmlContent = Str::markdown($content, [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: '[Pengumuman HR] '.$this->title);
    }

    public function content(): Content
    {
        return new Content(view: 'emails.announcement');
    }

    public function attachments(): array
    {
        return [];
    }
}
