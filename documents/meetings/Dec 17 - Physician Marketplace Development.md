# Physician Marketplace Development

Meeting transcript, Intercept Live design phase.

- **Date:** December 2026, the week before Christmas (the transcript doesn't give the exact date)
- **Client:** Diego Reino, Israel Villanueva
- **Design team:** Julio Caunedo, Carlos Jimenez
- **Unidentified:** Speaker 5, Speaker 6

## Summary

### Topics

1. **Physician marketplace.** Diego sees it as "Uber for physicians". He described it in two phases:
   - **Phase 1 (one to two years):** a marketplace inside one health system in one state, where every physician is credentialed in the same system and licensed in the same state. Examples: Integris (16 hospitals in Oklahoma) and Cleveland Clinic (eight hospitals in Ohio).
   - **Phase 2 (about five years out):** national licensing, once the law allows it.
2. **Licensing across state lines.** Israel remembered states that let out-of-state physicians give telemedicine care without a local license (ChatGPT named Arkansas and Alaska, and he thought Kentucky had exceptions for underserved areas). None of this is verified; the client will look into it.
3. **Request specialist.** Julio showed the prototype's flow: the specialty, the urgency (emergent, urgent or routine), a question, the eligible specialists with their availability and stats ("consulted 12 times, responds in 9 minutes"). Diego asked for two things:
   - the specialist's side of the request, seen by every eligible specialist in the network;
   - a general request any eligible specialist can accept, as an Uber driver accepts a fare, with a star-style rating.
4. **Feedback on the prototype.** The team will share the published prototype with the open questions, assumptions and rationale for each module, so the client can validate them. Monitoring comes first, as a test of the format.
5. **Scope.** System admin and client admin are deferred; the focus is the clinical piece.
6. **Handoff, Inbox and care team chat.** Julio showed the new handoff, and split messaging in two: the Inbox (asynchronous) and the care team chat (real time).
7. **Shared task dashboards.** Diego will share a JAMA publication on spontaneous awakening and breathing trials (SAT/SBT), run on one dashboard by a remote intensivist, a bedside nurse and a bedside respiratory therapist. He wants:
   - dashboards for protocols like this one, where the bedside and remote teams work in one place instead of texting;
   - tasks checked off automatically from the EMR (e.g. sedation turned off starts the SAT), so nothing is documented twice;
   - notifications on the bedside nurse's phone, e.g. "Dr. Villanueva entered an order", which the nurse can turn up or down.
8. **Family members.** Diego wants family members to join rounds by video from an SMS link, as doctors already can through Seba. Julio showed the AI-written family updates; Israel and Diego asked that they translate medical terms into plain language, in the family's own language.

### Decisions

- Investigate the marketplace now and expand the prototype toward it, ahead of the original plan.
- Defer system admin and client admin; focus on the clinical piece.

### Next steps

1. **Julio:** email Diego the prototype link.
2. **Julio and Carlos:** share the published prototype with each module's open questions, starting with Monitoring.
3. **Design team:** research approaches to the marketplace.
4. **Diego and Israel:** research cross-state licensing.
5. **Diego:** share the JAMA SAT/SBT publication.

## Transcript

### The marketplace: "Uber for physicians"

**Diego Reino:** the marketplace, I I really genuinely think about it like Uber. I I mean, I really think about it like Uber for physicians, and it's only something that will be possible in a regulatory landscape where, you know, licensing is national.

And I think we're making progress in that direction. So we're probably three or five years away from being able to use this. But if we want to be ahead and we want to start building something that we could even potentially use even outside of a national licensing system, but maybe on a smaller scale from a marketplace perspective, of how a network of hospitals can potentially that are within the same state potentially use our marketplace system to generate consults for patients in different parts of one state where there is not access to certain specialists. So you might say, you might say, In Oklahoma, you have the Integris system. They have like 16 hospitals in the state of Oklahoma. Some of those hospitals don't have access to specialists, an orthopedic surgeon, for instance. But maybe we create a micro marketplace that that is only for the state of Oklahoma. Let's just say within a hospital system that has 16 hospitals, but but they may be 500 miles away or 300 miles away, whatever it is. So you're not going to get access to, you know, different special different hospitals within the same system is going to have access to different specialists. So you might envision a scenario where someone might want to use the marketplace Even within their own system, because everyone is credentialed within the same system, licensed within the same state. So that might be phase one, and that might be something that happens in the next one or two years. And then phase two would look more like a national licensing system, where there's only one license you need to have prac-- to be able to practice everywhere in the United States, that might be five years away from a from a legislative perspective that will then allow us to leverage our technology platform that is already ready to go when the you know state licensure laws follow. So, I I think it's reasonable for us to start contemplating now and working through that part of it now so that we can that will help sell it to some of the big hospital systems that have many hospitals within a single state, like the Cleveland Clinic, right? It has eight hospitals within the state of Ohio. and has other hospitals in other states. So you might envision a scenario where somebody like the Cleveland Clinic might want to use a marketplace environment where consultants can easily be called upon through a central registry system technology platform. So I think that it's you we're ahead of schedule here in what we're doing. You guys have done a phenomenal job.

**Julio Caunedo:** Mhm.

**Diego Reino:** And we have said, you know, the marketplace is sometime in the future, but maybe that's wrong. Maybe the marketplace should be looked at now in some more detail and and start contemplating what that might look like because that might be a major selling point for hospitals that don't need services and only need technology and want to be able to access the system through a marketplace type environment that looks like Uber, looks like Uber, but for doctors.

Israel, what do you think of that?

**Julio Caunedo:** Yep.

### Licensing across state lines

**Israel Villanueva:** It I I was as I was listening to the conversation, I was actually typing some stuff into ChatGPT because, to my knowledge, even in the current state, I thought that there were certain states in which state law allowed out-of-state physicians who are not even licensed in that state to render aid or to or to provide telemedicine.

**Diego Reino:** As second opinion, like second opinion kind of things, right?

**Israel Villanueva:** Yeah, yeah. I seem to recall seeing that even before the pandemic, but I just typed in, and it seems like maybe those loopholes have been closed or tightened. Um, ChatGPT is saying things like, uh, out, uh, Arkansas, Alaska, um, And that's basically it.

So I was kind of hoping to use that as the launching point because you can imagine a scenario that you could go to a bunch of hospitals, right? So we have this marketplace. All these physicians are embedded and credentialed by us. They don't even need to. They're not even licensed in your state. You can use them whenever you want. But I think we have to do some more research on this because I'm not entirely convinced that what ChatGPT is responding to me is accurate.

So barring that potential avenue, I think the next avenue is exactly what Diego said, which is, um, which is perhaps marketing to large established provider networks with maybe states that have a very easy pathway. Let's say not necessarily a huge, not necessarily a full medical license, but maybe a permit.

Or like maybe even a time. I think again, with I'm going off the top of my head, I also thought that some of those states that required a permit that made exceptions, so they now require full licensure, had like exceptions for underserved areas. One or two had a cap, perhaps, on the in on the number of times it could be done. I seem to recall it was Kentucky was was one of these states.

Well, does that ring a bell, Diego? No, I I I think you prob you you know it more than me in that scenario, like in terms of those laws.

### Bringing the marketplace forward

**Diego Reino:** It doesn't it doesn't ring a bell for me. The first thing that you said, which was states being able, physicians being able to render a second opinion across state lines as being legal, that that is something that that I have read. But I think, and we can we can, I think it's it's on us on our end to look a little bit more deeply into what the opportunity actually means, but for, you know, I don't want to take up too much of Carlos and Julio's time on this. I think the decision point right now is simply to say that is it worth our effort today to expand the prototype to involve the marketplace environment, which is the marketplace to me, it's genuinely the last step, like the after everything has come together beautifully, the marketplace is the last switch to turn on. But I think that there's probably some, there's probably something to be said about pushing up the timeline on that because I do think that when I practiced at the Cleveland Clinic, I was in Weston, Florida. I If I needed a special type of, um, Like, you know, a special type of a specialist that I didn't have access to in Weston, you know, we would send them outside of the Cleveland Clinic system. We would send them somewhere else. Maybe we would send them to Memorial, or we'd send them somewhere else, okay, if we didn't have that specialty. But I can promise you that that specialty was available In Cleveland, okay, it was available in Cleveland, but I just didn't have the avail-- I didn't have access to that person because we didn't have some that type of a marketplace environment, right?

**Julio Caunedo:** Yeah.

**Diego Reino:** And and so you can envision a scenario where for for just something like that, it would be pretty easy to to it would be pretty easy to sell that to the Cleveland Clinic and say, now you have a system where your clinicians can communicate all throughout your entire enterprise. You know, they can communicate through the entire enterprise and be able to deliver care for that patient. You know, Ahead of the thought that this is a national thing where everybody, all hospitals are tying into the marketplace. So, you know, I think it's worthwhile looking into it now. How would it look? How would it feel? What would be the functionality of it, right? How can we envision scenarios? You know, I keep thinking about the scenario of of a patient in the middle of nowhere who needs a specialist is in the emergency department but needs a hand surgeon and there's no hand surgeon available and they consult someone through an Uber-like mechanical process where a physician can just accept just like if your Uber driver accepts the next fare, right? They just accept and They now see the patient. They do the evaluation. They look at the x-ray. They make a recommendation. They say, oh, no, this is an emergency. It needs to go right away to the next nearest hospital. Or nah, just splint it, wrap it, do it this way. Let me show you how to do it, and then follow up with a hand surgeon in next week, right? Like that's valuable to patients in in those environments. So, I think it's worth it. I think it's worth investigating that now and and and and expanding on the marketplace.

### Request specialist in the prototype

**Julio Caunedo:** Yeah, has been working on that. Of course, needs to be more more work. And how I do the the work, the design work, everything is based on a foundational specifications. And for example, what I add to the to the application is this: the this is the care team, and you can request an specialist, right? You can request an specialist. You say the specialty.

**Diego Reino:** Uh-huh.

**Julio Caunedo:** uh cardiology, how urgent it is, you know, a question for that, for for him is like a initial thing, emergent, urgent or routine, and then you send, uh, you know, the the request. I have initiated that uh kind of a request specialty uh flow, right? So this is where I am right now with that. But uh, of course, uh, maybe I have a lot of stuff to to do. I need to put back a lot of open questions that I need to consolidate to make it uh fully functional, you know? For example, this this is that the guy is calling and you join me into that, right?

**Carlos Jimenez:** That's the I mean, Yeah.

**Julio Caunedo:** Okay, so it is the care team, the team, you, and the specialty all together, you know. So I initiate that that that work somehow. Of course, big part of that is the management part, you know, the having the the entire marketplace in in the in the system in order to the operate, you know. But

**Carlos Jimenez:** Y Yeah. Ah.

**Diego Reino:** Right, and and I think we need to be able to show it. We need to be able to show it most importantly from, I think the way that it would make the mental image for people is to show how it looks like to the to the specialist, right? Because there's there's Eleven endocrinologists that are part of the network, that are part of the marketplace, they're all located in different parts of the country or wherever they're located, and they're all seeing this request, right? What you just showed us is perfect, but it's it's specific to one person, right? One one person is viewing this.

**Julio Caunedo:** Yeah, for example, this is neurology, five eligible, and and this would be five eligible for this particular scenario with this particular patient, and yeah, exactly that what is happening at the moment. And you can see in consult available now who is available, who is not, and then you can choose

**Speaker 5:** Right.

**Julio Caunedo:** from here, yeah, but for sure, what you are mentioning is something like you can send a request to like a board request to everybody instead of choosing, right?

**Diego Reino:** Right, right. Like a general, like just a general request that that goes out to a lot of people.

**Julio Caunedo:** Yeah, what I have here is that basically you need to select one, right? It's not like a just let just send the request and whoever picks the request, it is coming to the, you know.

**Diego Reino:** But you- you- you

**Israel Villanueva:** ah.

**Diego Reino:** Ah.

This is great.

Yeah.

**Julio Caunedo:** Bora, ya.

**Diego Reino:** That's great. That actually, that's a great start. That that kind of it's almost like um like a star, you know, like Uber has a star system, you know, like is a five star driver or is a five star passenger, and you kind of started with that a little bit, you know, was consulted 12 times, responds in nine minutes.

Yeah, I mean, I think it's—I don't know what you think, Israel, or or Julio, Carlos, or Becky. I think it's worth starting the investigation and into this, and trying to expand, trying to expand into it.

### Sharing flows and open questions for feedback

**Julio Caunedo:** Yeah, for sure, for sure. What I what I what my plan it is to finish, you know, everything and even review a lot of stuff here are done, but I would like to review all the scenarios and states for each things, each particular flow. And somehow, maybe I'm not sure, Carlo, if how we can do that, that

**Speaker 6:** I agree.

**Julio Caunedo:** to share with you guys the in a in an easy way the flows and open questions that you can provide feedback so we can get that knowledge from you guys to make it how it should be, you know.

**Diego Reino:** ¿Qué?

**Julio Caunedo:** Because maybe that is something that I am assuming that have to be that way, that is completely wrong, you know. So maybe I create something like I can share with you guys for a specific interaction or flow, and from there you can provide feedback. But I will provide open questions and my entire rationale behind the the flow and the designs, so you can validate that, you know? Maybe maybe that is something that we can do.

**Speaker 5:** ¿Dónde?

**Carlos Jimenez:** Yeah, yeah. Usually, Julio, well, I I don't know if you already shared the well, I don't remember to be honest. Did you share the the link for for the published prototype? I think you you did, right? Okay, so I think that the next thing would be maybe shared having a shared spreadsheet or something, or Flow.

**Julio Caunedo:** Yeah, yeah, yeah. Yeah.

**Carlos Jimenez:** or per module or per section or per feature as you as you want to call it, and put in there like the open questions for for Israel or Diego or Lisa May to to provide feedback on that and make the if needed make the the changes for for for sake.

**Julio Caunedo:** Yeah, yeah, yeah, yeah, for sure. I have all that, you know, assumptions, gaps, decisions that needed, things like that. But everything is like in in in code, right? So I need to translate that into in a UI that is easy to digest so you can interact, you know?

**Carlos Jimenez:** Yes.

Ujú. Ujú.

Yes, yes, yes. Because basically, what what we need to have, obviously, we we need to to start checking and and doing this research for the marketplace and the best ways and alternatives to do it. But also, what we also need is to to provide like a a closure, right, to to the previous milestones, right?

**Julio Caunedo:** Exactly.

**Carlos Jimenez:** So yeah, okay. I think we can share that after this call with you guys, and you can take a look on the published prototype, if there's a mistake, provide some feedback. Obviously, we will share with you like open questions and where to look at it for them, so we can make sure like our assumptions are in place, or maybe we need to change something that. And based on that, we can say, okay, this state is perfect for you, it complies with all you need, we can continue moving. In the meantime, we will do the research for

**Diego Reino:** Hola.

**Carlos Jimenez:** or the marketplace stuff.

**Diego Reino:** Okay. Let us know how we can help, but I think those are good next steps.

### Scope: the clinical piece first

**Carlos Jimenez:** Okay. Uh, still just to be at the same page. So these two items that Julio mentioned, like the, again, sorry, system admin and client admin, those two would be like for a future phase or deferred. I don't know how how do you want to call it.

I think so.

**Julio Caunedo:** Uh-huh. Yeah, we are going to focus in the in the clinical piece of it.

**Diego Reino:** Claro.

**Carlos Jimenez:** Okay. So main focus now is Yeah, I think so. Okay.

**Israel Villanueva:** Cool.

**Carlos Jimenez:** poquito.

**Julio Caunedo:** Good. Good. Okay, sounds good. So, what is what is the the the the next step? I believe would be like kind of a create our first kind of a way to for me to translate what we have now. Yeah, and maybe we can do you know the for example the monitoring, right?

**Speaker 6:** Alrighty.

**Julio Caunedo:** share data with you guys in a way that you can provide feedback in an easy way and see all the rationale behind what we have in the prototype. If that data workflow works for everybody, then we can continue and then put all features and all flows one by one, you know.

**Carlos Jimenez:** That makes that's fine for me.

**Julio Caunedo:** Yeah.

**Carlos Jimenez:** Okay, cool. All right. Anything else?

spoiler

**Julio Caunedo:** No? Not really?

**Carlos Jimenez:** uh, interested at him.

### Prototype link

**Diego Reino:** Julio, can you do me a favor? I don't know why I I am having the most difficult time. Can you just can you please resend the link to the the to the to the application? Can you just send it to me via email? I I cannot find it for some reason, and I thought I saved it to my bookmarks, but I did not.

**Julio Caunedo:** Yeah, yeah, I will-- I- I- I was in.

**Carlos Jimenez:** If you could, thank you so much.

**Diego Reino:** All right. Well, thanks so much, gentlemen. I appreciate all the the hard work. This just keeps getting better every time. Every time we meet, you you pull something new that I haven't I haven't seen. So I I very much appreciate that. So look forward to to to keep working through it and kind of go from there.

### Handoff, Inbox and care team chat

**Julio Caunedo:** Yeah, I also created this, the handoff, something new, right? The still I would like to make this better, but uh, it is in place right now. Uh, something else that I I did it is the this I will have a have a big conflict between this the inbox that is a asynchronous kind of a communication versus the what I had before here was a messages. So kind of we have like a two messages things that works completely different. What I did is like this could be the care team chat that is a live, you know, real time, and the inbox it is a communication but it is a asynchronous, right? The Uh, so yeah, I did a lot of work in that aspect in those different scenarios as well. Uh,

### Shared task dashboards (SAT/SBT)

**Diego Reino:** Yeah, I think we're we we are I think we are responsible. So, gosh, I'm going to share with you. I'll make a note, but I'm going to share with you. So there was a recent publication in JAMA about the use of Anyway, how to manage the ventilator with spontaneous awakening trials and spontaneous breathing trials, and It was a perfect example of how technology is creating a dashboard, and that dashboard is a is influenced or touched by both remote people and people at the bedside. And in this case, it was a remote intensivist, a bedside nurse, and a bedside respiratory therapist. So three different people, two bedside, one remote.

influencing and affecting a single dashboard, and that dashboard was very specific around completion of tasks associated with waking the patient up and taking the breathing tube out at specific times and specific criteria and specific criteria that led to failure of these tasks, like exclusion criteria. So we have I have the publication and I'll I'll I'll share it. But mostly, what I I want us to think through is how developing how developing that that dashboard, that task dashboard, that and and demonstrating how we can with a prototype being able to demonstrate how Someone at the bedside can can manipulate that dashboard, make changes to it, as well as someone virtually, so that we're all living in a single a single environment for for that particular topic, for that particular problem. Okay, and it's our responsibility, I think, Israel, to think through like, you know, there's that SATSBT paper and that protocol. One example.

There's probably a hundred more examples that we can think of, environments where having a dashboard type environment, protocolized environment where we're working together with the bedside, that allows for the dashboard to be the living, breathing tool so that there's less talking, texting, communicating, and people are just living within that dashboard in real time that's constantly changing. Um, that's where I think this technology will

**Israel Villanueva:** for right off the top of my head.

**Diego Reino:** Right. So, and and that's, and I think if we sit down and think about it, we can think of more. But but I like there's there's a difference between like the inbox where there's synchronous and asynchronous communication with the bedside through SMS, kind of one you know just back and forth dialogue.

That's necessary. That's a basic thing. That's something that exists today, and in in in you know is commercially available. What I think what what we need to do to be outstanding is to is to build a platform that that people can touch and influence from the bedside. And I think these these type of dashboard environment is what is going to bring people from the bedside and bring people from the remote and let them live in one environment together. Whereas right now, the only way that they touch these platforms is through text. That's it. They don't change anything to it. They don't influence it in any way. They don't say SAT completed, SBT completed and failed, and this is what happened. They don't touch it in any way.

And I think what we want to be able to do is integrate this into the EMRs so that there isn't duplicative documentation, but also make it so that the documentation is happening automatically, right? Like if we see that You know, if the system can see that the patient's sedation has been shut off for the SAT at the beginning of the morning, then it can automatically check it off within the dashboard. SAT, you know, ongoing or completed, initiated, whatever it is. I know this this starts to get very medical very quickly, but I'm just trying to speak to the concept of Of a dashboard environment where people are contributing to it from a variety of different locations, and it's already happening in practice, but in a very rudimentary technological way, right? It's very, very basic.

You know, but it's already been created in a very basic way. We just need to be able to expand upon that and do it for a variety of different workflows so that it all lives within this type of a dashboard that that people can touch and influence. Does that, Israel, am I making sense? Like, am I

**Julio Caunedo:** Yeah, yeah, yeah. It's like a room control of everybody's there basically interacting at the same time.

**Carlos Jimenez:** that makes total sense.

**Diego Reino:** Yeah. Tracking at the same time, touching it, people can see it on their phones, right? Like I am I'm envisioning a system, a scenario where bedside nurse is, for instance, will receive a notification and they can they can turn up or turn down the notifications depending on how annoying it is, right? But they might see a notification that Dr. Villanueva entered an order.

**Carlos Jimenez:** Mm.

**Diego Reino:** Ujú. Right? They might see it come across their phone. Dr. Villanueva entered an order. Right now, right now, the only way that they know something like that happened is if they have to go look at it, or Dr. Villanueva has to send a message through Epic Secure Chat saying, "I put in the order for LevaFed."

Please start it, and then they go into the Epic, they look in the system, they say, "Oh, there's the levaFet order. Let me, let me, you know, reconcile it. Go get the drug from the Pyxis, hang it, and you know."

Right now, that's it's it's a multi-step fashion. Whereas if they just have a system in their phone that tells them Dr. Villanueva made an order, it alerts them to the fact that things are happening, right? And if they have to do something to reconcile, they might just be able to quickly put something into the computer, into their phone, and say, you know, leave if it started. And the and the checklist, the the the dashboard, Documents it, like I completed it, right? It completed the tasks, and and if you make AI drive some of this, it'll be even better. Um. So so that that's where I'm thinking in you know in my mind.

**Julio Caunedo:** Okay, okay, perfect. Yeah, for sure. Yeah, yeah, we can do a lot of stuff here. We just we need to to plan. The basically

### Family members on video calls

**Diego Reino:** Yeah. The other thing that I was thinking, the other thing that I was thinking about, I just want to call it out because I don't want to forget. But we've talked about this before, so we've talked about this before. But I do think it needs to come to the forefront, which is Um, thinking about this a little bit in terms of how it can translate into people's personal devices, right? Like, um, in other words, if there's a family member, um, who wants to be able to join a conversation, join a video session that is happening with a doctor, this happens all the time.

Okay, and and I don't know what your world is like, Israel, but this this drives me insane. When I make rounds in the ICU every day, I I I walk into the patient's room, and the patient's I'm talking. I spend 10 minutes talking to the patient, and then the patient says, Hey, Doc, is it okay if we talk if I call my if I call my sister, my great grandmother's niece's niece's nephew's uncle? Is it okay if we if we call them? And and and so then I wait for them to pull out their phone, look through their uncle, you know, you know, uncle Veto's, you know, phone cell phone number. They call Uncle Veto, they get him on the phone, And now we're having a three, you know, I'm in the room, the patient's in the room, their uncle is on is on the on the cell phone, and we're we're having a conversation, right? That is so unsophisticated.

Uh, that would that would be such a better high value interaction if it was if it was better timed, right? If like the nurses knew that the doctors are making rounds and we can start, we can send, you know, we can send the family member a link that that that link can just be clicked. It's an SMS link, That link can just be clicked on, and now their face is on the camera. The family's face is on the camera, and we are, you know, we are either remote. In our case, it's remote, right? So our physician is on the camera, the patient's in the room, the nurse is in the room, And that's and and that helps solve so many issues, answer so many questions. Um, it avoids so much. It just everything can get done at once, right? And and

**Julio Caunedo:** Yeah, well, I- I-- No, go- go ahead, go ahead, yeah.

**Diego Reino:** No, so so like I I just I'm thinking through the applicability of our platform in its ability. It already exists today. Seba, you know, Seba, we can send a doctor, we can send a doctor an SMS link through Seba, and they can join a session.

We need to be able to do something similar, not only for doctors, but for patient family members, right? And something like that.

### AI family updates

**Julio Caunedo:** So I initiated that family communication that we can incorporate the you know the video call and all that. But I initiated the flow and that you can you know update all for family members. But right now it is just basically text. This text it is generated by AI. You can Uh, review and modify, and then you can send the update, right? Uh.

**Carlos Jimenez:** Yeah.

**Diego Reino:** Yeah, I think that's great too, right? Israel, just send a text, right? You're sending, you're preempting them with an AI generated summary of what happened overnight with their family member, and and it it will just automatically generate this, and and and we just have to click send, right?

**Israel Villanueva:** The AI should should translate the medical speak into layman's language as well.

**Diego Reino:** Right, right, and in the identified native language, correct. Um.

**Julio Caunedo:** Yeah. So, yeah, I decided that worked as well.

**Diego Reino:** Awesome. You're always a step ahead of us, Julio.

**Julio Caunedo:** Yeah, yeah, getting getting creative, trying to

**Carlos Jimenez:** Y

**Diego Reino:** Yeah, yeah, that's what I love it. I love it.

### Close

**Julio Caunedo:** So yeah, so I think we're good, and let's continue then.

**Diego Reino:** Sounds good. Anything else, guys?

We don't want to wake up that we don't want to wake that guy up in your background there, Julio. He's he's he's using his pillow very effectively. He's very peaceful.

**Julio Caunedo:** Oh, no, two of them.

**Diego Reino:** Oh my God, that guy's using his pillow very, very well. Oh, we're waking him up. He knows we're talking about him.

**Carlos Jimenez:** Ah.

**Diego Reino:** All right, guys. Have a happy Merry Christmas, and we'll we'll be talking soon. Alrighty.

**Julio Caunedo:** Espera aí, gás. Yeah, sure. Thank you. Bye bye.

**Carlos Jimenez:** Thanks everybody.

**Israel Villanueva:** Yeah.

**Carlos Jimenez:** Yeah.

**Diego Reino:** All right. Thank you. Bye bye.
