---
title: Trying to schedule a WeChat message
date: 2025-11-25
tags: [life, cs]
author: R
location: Manhattan, NYC
---

Tonight I noticed that I still hadn't replied to someone I met at a networking event. It was late enough that the next morning seemed like a better time to send the message. Email has a "send later" option, so I wondered if WeChat had an equivalent.

Ordinary WeChat accounts don't seem to have it. WeCom has APIs for workplace use, but for my message I could either set a reminder or try automating the Mac app.

## The desktop-automation version

The simplest idea I had in mind was to use Python plus something like `pyautogui` on my Mac:

1. Open WeChat.
2. Search for the contact.
3. Paste the message into the input box.
4. Hit Enter.

A `cron` job could run `python3 send_wechat.py ...` at 9:15 the next morning. If I closed the MacBook overnight and it slept through that time, the job would miss its run. I'd have to leave it awake and logged in, with WeChat running.

There's also the question of window focus. A notification could send the keystrokes to another app, and a change in the WeChat window could throw off a click based on screen coordinates. For one follow-up, keeping the Mac awake and relying on simulated clicks seemed like a lot to arrange.

## The bot version

I looked through some WeChat bots on GitHub. Some automate the desktop client. Others use reverse-engineered protocols to imitate a web, iPad or Mac client. The latter have quite a bit of code for maintaining a messaging connection.

Several parts came up in more than one project.

### Transport

The transport manages the connection to WeChat's servers, handles heartbeats, reconnects when needed, and turns the raw frames, XML or JSON used internally into something the rest of the code can use.

For personal accounts this is unofficial. A change to WeChat’s protocol could break the connection.

### Login and sessions

A typical personal-account bot logs in with a QR code.

1. The bot asks WeChat for a QR code.
2. It waits for you to scan it with your phone.
3. The bot gets session tokens/cookies.
4. The bot saves these tokens somewhere (file, DB) for reconnecting until expiration.

Official accounts and WeCom use different credentials (app IDs, secrets, access tokens), but you still need some layer to handle authentication and renew the tokens.

### Messages and contacts

Higher-level code works with objects like `Message`, `Contact`, and `Room`.

A `Message` has `from`, `to`, an optional `room`, and a type (text, image, etc.). These objects usually come with convenience methods like `.say(...)` to reply or send a new message.

### Events and handlers

An event loop listens for new messages from the transport. For each one, it constructs a `Message` / `Room` / `Contact` object. It emits events like `on_message(message)`, `on_room_join(...)`, `on_friendship(...)`, `on_login(...)`.

Handlers implement the behavior. In a project that uses plugins, they might live in a directory like this.

```text
handlers/
    echo.py
    auto_reply.py
    welcome_new_member.py
    send_daily_summary.py
```

If I did write a scheduled follow-up bot, this is probably where the logic would go. I'd also need config files (for tokens, IDs, etc.), a database or key-value store to remember state, and some kind of scheduler (APScheduler, cron, Celery, etc.).

That setup makes sense for a bot that sends and receives messages regularly. For one follow-up, I'd still need to know whether the unofficial login would work in the morning and what using it might mean for my account.

## What I did instead

I sent the message that night. If the timing had mattered more, a reminder in the morning and a manual send would have been enough.

> In retrospect this is a much easier problem now and with the amount of AI tools available there's now a dozen of MCPs... Which is not something I'd expect a year ago, sometimes even if you follow up with everything happened you just don't get deep enough into it.
