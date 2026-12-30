# Clinician Specialist Marketplace Workflow

Meeting transcript, Intercept Live design phase.

- **Date:** December 30, 2026
- **Client:** Diego Reino, Israel Villanueva
- **Design team:** Julio Caunedo
- **Transcript:** automatic, wording left as recorded. It starts mid-conversation and mishears some words ("APIC" is Epic, "NICE" is Nancy, "eyes and nose" is I's and O's). A few turns labeled Julio Caunedo near the end, such as the one on line clearance, read like another speaker's.

## Summary

### Topics

1. **The first stage of the marketplace: one health system.** A large system such as HCA, Banner or Mercy shares its own specialists across its hospitals, in different states: an endocrinologist in Boca Raton consults for a hospital in Seattle that has none. Privileging and regulatory steps remain. Opening it across institutions comes later, once the rules ease.
2. **Real-time requests from clinicians.** Diego sees the main use as a clinician at the bedside asking for a specialist, as one requests an Uber: every eligible specialist is notified, one accepts, sees the patient by camera, and sends back a note with recommendations. The coverage requests Julio showed (shifts, a cardiologist for a week) still apply, as an administrative function.
3. **Request specialist in the prototype.** Diego likes it for patients in a monitored, integrated unit. The specialist should get a short synopsis before accepting (age, sex, history, why the patient is in, some vitals), and could start the note from a template.
4. **After the consult.** The requester sees the result in one place for all their requests, and may get a text message too. The specialist recommends orders; the requesting clinician reviews and places them.
5. **Specialties.** The list needs the common ones and a few very specialized ones, to show what the marketplace gives access to.
6. **Patients with little or no integration.** ICU and emergency beds may be fully integrated while regular floor beds aren't, and the bedside clinician may only have a phone. How the specialist sees the patient's information, and how the note gets back to the EMR, is open. Ideas raised, none chosen:
   - a short summary written by the bedside clinician, plus basic ADT data (name, location, medical record number);
   - a link from Intercept Live into the EMR, though a remote specialist may not have credentials there;
   - an AI agent inside the hospital's network that reads the EMR and sends a summary, read-only or writing the note back;
   - temporary RPM devices for vital signs, or dedicated hardware;
   - a PDF by fax or secure email, or people doing the step by hand at first.
7. **Cameras.** A room can have a fixed camera, a cart moved from room to room, or both. With both, the clinician has to choose one when starting a video consult.
8. **Storyboard.** Diego would like, at some point, a scenario that shows a clinician requesting a specialist, on a desktop or a phone.
9. **Family updates.** Diego saw them in the prototype and likes them.
10. **Shared protocol dashboards.** Diego wants small dashboards, like the sepsis bundle's, where the bedside and virtual teams complete one checklist, with a notification when a step is due. The example is spontaneous awakening and breathing trials (SAT/SBT), from the TEACH trial paper. Hyponatremia, hyperglycemia and central line clearance also came up; Diego questioned whether line clearance is multidisciplinary.

### Decisions

- Focus on the clinician's side of the marketplace before the administrative side.
- Add specialties to the request: endocrinology, orthopedics, infectious diseases, rheumatology, allergy and immunology, and heart failure cardiology. Israel also suggested adult congenital heart disease.
- Keep the three urgency levels (emergent, urgent, routine). Routine now means within 24 hours instead of today.
- Give clinicians a place in their workspace, possibly in the sidebar, for the requests they've sent and received.

### Next steps

1. **Julio:** design the clinician's flow end to end: the request, the specialist's answer, and how the requester receives it.
2. **Julio:** add the specialties to the prototype.
3. **Diego and Israel:** review the TEACH trial paper and list 5 to 10 clinical scenarios with multidisciplinary checklists, for Julio to build.
4. **Diego:** think through how patient context reaches the specialist when a bed isn't integrated.

## Transcript

### The first stage: one health system's own specialists

**Diego Reino:** Um, so, for instance, if you think of, like, the Banner—Banner Health System or the Mercy Health System, these systems have 50, 80 hospitals within their system. Or HCA, right, for instance, has a couple hundred hospitals within their system, okay, and across multiple states, all different regions of the country. In those environments, the HCA hospital in—in Boca Raton might have, you know, a specialist, an endocrinologist, or some type of a specialist, that one of the HCA hospitals in a different part of the country, in a more remote part of the country, does not have that specialist. And so what I envision is, is that in the near term, the marketplace will allow for the entire HCA system to be able to access its own physicians from in—from within its own system, even though, even though physically the physician is located in Boca Raton, but there is a need for a specialist, endocrinologist, at a hospital in—

**Julio Caunedo:** Seattle, yeah.

**Diego Reino:** Seattle, okay, and—and they can access this network via an Uber-type environment. They can access their own internal network that way. There's still some privileging, um, hoop—you know, hoops that have to be legal, regulatory hoops that have to be jumped. But—but I think that that is going to be the easy first step, is to say to HCA, "Hey, we're going to give you a platform that allows you to take your endocrinologist in Boca that is part of your HCA network and use that endocrinologist in Seattle, because you don't have one there," right? And so that is—that is kind of what I see the short-term first step of how the marketplace is going to function.

And then—then when the regulatory things go down, across state lines and across institutions, and the privileging and all that kind of stuff gets easier, then I think it's going to be a much more, you know, across all 50 states, people are going to be able to come in and out, especially in rural environments, where I think there's already some rules around second opinion, that kind of thing, that you don't need privileges. Some of that already exists. I don't—I don't know the details, but as we're building this, I want to think a little bit—I want to think about the marketplace in the near-term environment, and I want to think about it like, not necessarily—like, I want to think about it how it would be within—within a 50-hospital system, right, where specialists are located in different parts of the country but not all 50 hospitals have access to them. But this program will—will grant access to all 50 for all the specialists, and—and I want to create the vision, I want to create the story, even almost like, um, kind of like in the storylines that we currently have, right? Um, where is the—where is it? Why can't I see it?

That's interesting. Why can't I see the, uh, why can't I see the stories anymore?

**Julio Caunedo:** Yeah.

**Diego Reino:** Did you take that out?

**Julio Caunedo:** Uh, where? Uh.

**Diego Reino:** Oh, never mind. Never mind. Okay.

### A storyboard for requesting a specialist

**Diego Reino:** Sorry, I was clicking the wrong thing. So if, like, I'm thinking that at some point we might even want to add a storyboard scenario, just one, that demonstrates how, um, how someone can make a request. And I want to give the visualization of almost like how you would request an Uber. I mean, that is the simplest way of me thinking about it, but I want to create the visual storyboard that demonstrates someone is requesting—someone is requesting an Uber or a physician within their network, um, whether it's on a, you know, on a desktop or on a—on a phone application that is making the request.

And that request is then visualized, um, by someone who is eligible for the type of request that is being made. So a lot of what you've done already, like all this work that you've done already, um, I think all of it will—will apply. But I think that that is the vision of what we're trying to build when the marketplace comes into play.

### Administrative requests and real-time requests

**Julio Caunedo:** Yeah, the complexity of this, it is that it is too many, uh, roles and views depending on the role, right? For example, this is basically what you—I believe what you are saying right now, that this is a hospital, say, I need a cardiologist for this unit type, the date, whatever, and then post the request. And this will be, uh, visible to clinicians, right?

**Diego Reino:** Yes.

**Julio Caunedo:** And I can accept.

**Diego Reino:** Yes, but—but I think so what you just did, everything you just did, is something that I expect Becky, as an administrator, to do within the platform. That's almost like an administrative function. What I'm more imagining is the marketplace. Like, the marketplace, what you just did, will also apply. Will also apply. But I think the major use of the marketplace is going to be in real time. So it is a—it is a, uh, you know, it is a—it is an emergency room doctor in Seattle who has a diabetic patient who has really bad diabetes and is on multiple medications and is out of control.

Even though the patient is compliant, the patient is out of control and needs a specialist to help manage that, but they don't have the endocrinologist available in their rural hospital in Seattle. So they then make a request via the marketplace, because they're part of the HCA system. So they make a request via the marketplace and they say, "Requesting an endocrinologist," and then they can just give a brief summary of what they need, and then they send the request, as if though you're clicking on, you know, on Uber. And then—and then.

**Julio Caunedo:** And who can—who can send a request? Can be a clinician or needs to be an admin person? Can be.

**Diego Reino:** Clinician. Clinician.

**Julio Caunedo:** A clinician.

**Diego Reino:** Clinician, yeah. What you just did, what you just showed us, that's an example of something that I think more an admin.

**Julio Caunedo:** Exactly, an admin.

**Diego Reino:** An admin. That's more like, um, internal to intercept. We're trying to, you know, we're talking to our entire pool of physicians and—and clinicians, and so we might put out requests for open shifts and that kind of stuff. That's what you just did. That is an important piece of it. But I think the marketplace is more like a clinician user, and that clinician is trying to tap their much larger network. Because what happens in these hospitals is, "Oh, we don't have an endocrinologist. We don't have, uh, I don't know, there's a million different things. We don't have a—we don't have a heart failure cardiologist.

We don't have this. We don't have that. We just have very basic things." And so they can tap into this network and they'll find the specialist that they need, because there might be, you know, within the HCA network, there might be 11 heart failure cardiologists or something within the entire network. So then the physician, in real time, at the point of care, at the bedside, is in need of a heart failure cardiologist. He or she just makes a request via—via the application, and then now those 11 heart failure cardiologists are getting—are getting a notification.

Yeah, they're getting an alert, and one of them is going to click on it. And then they're going to click on it, they're going to evaluate the patient, they're going to use the camera to evaluate the patient, they're going to drop an encounter and make a recommendation to the physician who requested the thing, and that's it.

### Request specialist in the prototype

**Julio Caunedo:** Yeah. Well, I did—I was doing this part here, right, that is the, uh, basically the marketplace, that it was the admin side. But I did what you just said. This is the clinician, the clinician workspace, right? Then you have a working in a patient, and then you can request a specialist. Maybe this call to action should be maybe here outside, but this is the care team that is on the hospital, uh, and the bedside, the intercept team, if you want to, uh, have a communication with somebody within intercept, and then request a specialist.

**Diego Reino:** Well, from I can't see that. Where did you do that?

**Julio Caunedo:** You—you are here in monitoring. You need to get into.

**Diego Reino:** Yeah.

**Julio Caunedo:** Uh, if you click here, you are—you are not in the patient context, right? You need to be in a patient, right, first.

**Diego Reino:** Uh-huh.

**Julio Caunedo:** And then you click here again, and then you have a team, a care team, intercept team, and request a specialist call to action available. And that is in the patient context, right?

**Diego Reino:** Okay. But—but here, okay, so, so. Yes. Yes. This is perfect. I think this works. This—this is—this is good. Um, this is good for the physicians who are they themselves. They are users within the platform.

### Patients who aren't in Intercept Live

**Diego Reino:** So I think this is one way to gain—this is one way to do it within the platform, within the context of the patient. But you have to remember, you have to remember this: not every patient will be like a monitored patient. Do you know what I'm saying?

**Julio Caunedo:** Yeah.

**Diego Reino:** Like, there might be an emergen—there might be a patient in the emergency room that is not being monitored, is not within the intercept live system, per se, but they're within the EMR, they're within—they're within the EMR, and they're within the network of the hospital. And so the physician that is the far-away physician, the physician that's in Boca, can access the patient via intercept live, but the physician at the bedside may not have a dashboard available to them where they can access this information and use the workflow that you just used. They may only have, like, I want to try to create a scenario where—where they're using, let's say they're even using their phone, right? They're using their phone, and they have intercept live on their phone, and they can.

**Julio Caunedo:** Yeah, the only thing I see there that I would like to discuss is what you say, that the patient record, it is not in the intercept live application, right? Uh, so if you communicate in regards of taking care of a patient that is not in intercept live to another, uh, do a request and then start a flow, right, a conversation, how—how that communication, it is a record in the patient context, because the patient, it is not in the intercept application, right?

**Diego Reino:** I mean, I think Julio is—I know—I know exactly—I know your question, Julio. Um, I'm trying to think about it.

**Israel Villanueva:** So the issue is, is that the patient record is not in the intercept live environment, right, Julio?

**Julio Caunedo:** Yes. Yes. And that is.

**Israel Villanueva:** Could you—could the AI—could there be an AI agent that scrapes the EMR just to generate a synopsis of the reason underlying the consult?

**Julio Caunedo:** Well, remember, AI needs to have an API or something that really gets access to that EMR. And yeah, that's depending of what the API provides or.

**Israel Villanueva:** Could.

**Julio Caunedo:** Could, right?

**Israel Villanueva:** If there's no API, could an agent with the appropriate physician, you know, regulatory framework and contractual framework, could an agent just screen scrape, read the—read the computer screen? Let's say read a, you know, basically be like a human being and just, like, do what I would do, which is go to the EMR, open up maybe a HNP, and then generate the synopsis, and then include that in the consultation request.

**Julio Caunedo:** That would.

**Israel Villanueva:** That would solve the API issue.

**Julio Caunedo:** Wait, would you say that the AI can read a screen that is not—that is not intercept live, it's another application, right, in the browser, let's say, and read that information, understand what is in that screen?

**Israel Villanueva:** Yeah.

**Julio Caunedo:** Yeah.

**Israel Villanueva:** Like, basically what like Doc would do right now. Doc can do that.

**Julio Caunedo:** Yeah. Now, but how? Yeah, okay. Imagine that you can do that, right? You can do that? Now, when you do the, for example, you do a communication, you transcribe the communication, you say, "Okay, let's do this plan to the patient," then how you put that information, how you save that information and the plan of what is going to be done in that patient in that application that is not intercept live, if we don't have.

**Israel Villanueva:** Well, why couldn't it do the reverse? Just like the AP—just like the agent is reading the screen, why couldn't the agent just log on, log on, or and type it in, or send an old-fashioned fax since medicine is so retarded and backwards, that faxes, you know, can be sent?

**Julio Caunedo:** Oh, yeah. I mean, that is something that needs to be tested. And I know healthcare have a lot of security.

**Israel Villanueva:** And repeated workloads.

**Julio Caunedo:** You know, that maybe doesn't allow to do that, you know? Maybe Epic doesn't allow you to get access to any agent, for example, do something like that, you know? That is something.

**Israel Villanueva:** Even if the EMRs don't allow that, that would have to be something that's decided ahead of time in the master agreement, in so far as how to get the information back into the EMR. It could be something as simple that is specified in the contract, and then intercept live just generates a PDF and faxes it to the unit clerk, to the unit clerk, or to the relevant physician. It could be an old-fashioned fax.

**Julio Caunedo:** Yeah.

**Israel Villanueva:** It could be an old-fashioned secure email service.

**Julio Caunedo:** Uh-huh.

**Israel Villanueva:** Okay? And that could be all automatic. It's just that on the back end, we would need to obviously work out who is receiving it and the preferred communication method.

**Julio Caunedo:** Yeah. Okay. Yeah, generate whatever artifact in order to send that to the other entity that is not intercept live. Yeah, I mean. Yeah, but now it is assumptions. Yeah, that is something that we need to figure out what is possible or not, and can be many scenarios, right? Many, many, many applications.

**Israel Villanueva:** Yeah, it may be different scenarios for different institutions, depending on the level of technological sophistication.

**Julio Caunedo:** Yeah.

### Urgency levels and more specialties

**Diego Reino:** Sorry, Julio. I'm okay. So. So, I mean, I think, oh, shit, what did I—huh, somehow I closed everything. Oh, man. Oh, wait, here it is. I'm sorry. I'm going through the platform. I see. So there are the two orders: MRI brain without contrast. Yeah. So I think this is very good, but I think that—I think this is very good, but I think that this is very good in the context of a—like, this imagines the context of a patient that is in a monitored environment. So it's either the, like, ICU or the emergency department, maybe. Maybe.

**Julio Caunedo:** And your scenario, Diego, it is happening in real time. That is a need that I need to another physician at that moment, right? It is not something that, okay, I would like to consult somebody else today or maybe tomorrow. It is.

**Diego Reino:** Yeah. Well, I mean, I think—I think that—I think that the context, I think you have it right in terms of the context that you have, emergent, urgent, or routine. I think that's correct.

**Julio Caunedo:** Yeah.

**Diego Reino:** Can we just add a few—can we add a few specialties? I think it helps tell the story a little bit easier.

**Julio Caunedo:** Yeah, yeah. If you can mention that right now, it would be good.

**Diego Reino:** Yeah. Can we add—help me out here, Israel. Can we add endocrinology? Can we add orthopedics? Can we add.

**Israel Villanueva:** What are the ones that are there now? I can't see it.

**Diego Reino:** Neurology, cardiology, and psychiatry.

**Israel Villanueva:** Okay. Add infectious disease.

**Diego Reino:** Infectious diseases.

**Israel Villanueva:** Infectious disease. Add.

**Diego Reino:** Add heart failure cardiology.

**Israel Villanueva:** Now you're getting kind of into the weeds there, though.

**Diego Reino:** No, but that's on purpose. That's on purpose, right? Because.

**Israel Villanueva:** Because you're thinking about the Medicare risk of.

**Diego Reino:** No, I'm just—I'm trying to demonstrate with the—like, I think one of the tremendous values of this is, like, is that this marketplace will get, like, you might have a cardiologist in a hospital, but you don't have a heart failure cardiologist. And heart failure is one of the leading diagnoses for why people go into an emergency room. And so, you know, if you're a general cardiologist, you may not want to treat a patient who has advanced heart failure.

**Israel Villanueva:** Well, that—yeah. In that case, you just, Julio, add adult congenital heart disease. I mean, that is an uber specialty. Those patients are extraordinarily complicated, and that is something people that get totally mismanaged by people who don't do it all the time.

**Diego Reino:** Right. I'm just—I'm trying—like, I think we need the bread-and-butter stuff, like infectious diseases, which is not really bread-and-butter, but it's the basic, right? The medicine-derived specialties: infectious diseases, rheumatology.

**Israel Villanueva:** Rheumatology is a big one.

**Diego Reino:** Yeah, rheumatology.

**Julio Caunedo:** Allergy. Allergy.

**Diego Reino:** Allergy and immunology, infectious diseases. What was the first one I said?

**Israel Villanueva:** You said congestive heart failure cardiologist.

**Diego Reino:** Heart failure cardiology, endocrinology, orthopedics, so we need some things to be very specific, like very obscure, because it's just to deliver the message that what you can think of a list of 100 different types of specialists, right? But that's not the purpose. Like, we just want to demonstrate that you have all of the bread-and-butter stuff: neurology, cardiology, psychiatry, ID, et cetera, but a lot of hospitals won't have access to those types of specialists. But then hospitals, even within a large network like HCA, will not have access to specialists like heart failure cardiologists. Even though they have a cardiologist in the building, they may not have a heart failure cardiologist.

And so this is where a specialist can request another specialist that has a second set of eyes to give more specialty care, right? And so you have to make it a little bit in the weeds, a little bit, you know, very, very subspecialized to demonstrate the concept of what the platform can do at its highest level, right? But it won't be the most commonly used. It'll be cardiology, neurology, infectious diseases, because that's what nobody has, right? But, you know, there's some of them that even hospitals that are more sophisticated won't have a heart failure cardiologist, even though heart failure is the most common, you know, one of the most common reasons people end up in the emergency department.

### Keeping track of requests

**Julio Caunedo:** Yeah. So what I'm getting here, Diego, it is basically you as a clinician will be able to initiate a request, right? So in your environment as a clinician, maybe we need to add something. Maybe it is here in the sidebar where you manage your requests. You can see the requests you have sent, what happened there, and the ones that are pending or coming, right?

**Diego Reino:** Yeah, I think that's a good—yeah, I think that's a good idea. I think that's a good idea, because that's how people think about it. If you're a physician, you think about it. When you're thinking about, "I have to go see this patient again," I'm usually thinking, like, "I don't want to see the patient until I know that the heart failure cardiologist has seen the patient," because I'm just waiting on the heart failure cardiologist's opinion, you know, before we take any further action. So I don't want to talk to the patient yet. I don't want to talk to the patient yet unless the heart failure cardiologist has given an opinion. So I'm thinking, "Did the heart failure cardiologist see the patient?"

So if I have a dashboard that I can look and say, "Oh, wow, yeah, he saw the patient, there's the end result," then I can quickly see that and say, "All right, let's go talk to the patient," you know?

**Julio Caunedo:** So what you described just right now, in my head, it was like a referral, that you referred a patient to a heart failure cardiologist.

**Diego Reino:** Yes.

**Julio Caunedo:** It is the same that a request specialist. It is something that happens with you at the same time, both together, the clinician and the other part. But what you're saying that is, it would be not at the same time, both clinicians together with the patient can be.

**Diego Reino:** Sometimes. Sometimes, yes. But most of the time, no. Most of the time, I might make my request to the marketplace. I might make the request, and the physician that I'm requesting from help will see the patient on their own time. And sometimes they'll deliver a message back to me. So in the hospital, when you're standing inside the hospital, right, we have to think about inside the hospital and then how that applies, how that applies to the big picture, right?

### How a consult works today, and in the marketplace

**Diego Reino:** So here is actually what would actually be nice. Let's walk through this for a second. So in the hospital, if I see a patient and I say, "The patient needs to see a consultant, we need a heart failure cardiologist to see this patient," we will request a consult, and we do it two ways. Number one, we put the request inside the EMR: consult to heart failure cardiologist. Number two, we send either a secure chat message or we make a phone call and say, "Hey, can you guys see this patient?" Okay? So that's what happens today. In a more sophisticated environment like the marketplace, again, I'm sending at the bedside, I'm sending that message to the heart failure cardiologist who's inside my building.

I know who he is. I had lunch with him today, right? So we're sending—there might be three or four in my building because we're a heart transplant center, but most heart centers, most centers in America won't have one, right? And so, but for us, it's like, they see the patient and he's going to send me a text message, right? He's going to send me a text message to say, "I saw Mr. Smith. Yeah, we need to do the following." Okay? That's what's going to happen. Or he's going to give me a phone call. One of the two things is going to happen, right, after they saw the patient. And if it's an urgent consult, they're going to see the patient urgently.

If it's not, if it's routine, they'll call me tomorrow. They'll call me tomorrow and say, "Hey, I saw Mr. Smith. Yeah, he blah, blah, blah." Okay? That is what happens in real-world medicine today inside the building. In this environment, where it's across the country, and I don't know this person, okay, what would be most ideal within the marketplace is that we have what we've created here, okay? We've created here. But when they're getting their request, when the notification is being sent out within their Uber application and they're getting their request, they're going to see a small, a small little synopsis: 67-year-old male with previous history of heart failure, now in the hospital with acute decompensation of heart failure, and then maybe some vitals, okay? So they get that.

They choose to accept the consult. Once they accept the consult, they see the patient virtually via camera. They do an assessment. They make their recommendations. They put their recommendations in Intercept Live, right? They document a note within Intercept Live. And maybe they even have options for a few templates. Maybe there's a heart failure template note that they can just pull up the heart failure template note and then make adjustments to it, okay? But that note is pulling in all the information from Intercept Live, whatever information is there. And then after they've completed their recommendations and they sign their note, that note or that recommendation is being sent back via the dashboard you have here that you're putting on the side, okay?

That is a place to—is a place to manage all of your pending requests. And then it might also send an SMS notification to that physician saying, "Heart failure cardiologist saw the patient. This is what they said," okay? Because again, if we're trying to recreate that, normally, if it was me and you, you were a doctor, I was a doctor, and we were in our building, you would just call me or you would just send me a text.

**Julio Caunedo:** Yeah.

**Diego Reino:** This, they're not going to do that because I don't know you, right? But the system is going to generate the same environment where a notification is being sent to you that says, "Mr., you know, Dr. Caunedo said patient is in acute heart failure. Let's get an echo. Let's start, you know, GDMT. Let's start all the things for heart failure. These are my recs." And so then when I look at that, I might say, "Oh, okay, that's what we're doing." And I might just get on the application and the system is already making recommendations for the orders based on what the physician said, and I just have to agree.

That's it. And I put in the orders. Because they're not going to put in the orders, but they made recommendations just like you did. You made, you know, they'll put in recommendations for orders and you just have to attest to it, right? And then it's complete.

### Routine: within 24 hours

**Julio Caunedo:** Now, these three options, maybe we need another one that is saying, "Hey, I want an answer before this day," right?

**Diego Reino:** No, I think this is fine.

**Julio Caunedo:** Because here is emerging that is basically now, within an hour today, maybe it can be something before tomorrow, you know? Before.

**Diego Reino:** I might just say routine. I might just say within 24 hours. Instead of making it calendar day, you can say within 24 hours. Because if it's 3:45 today and I'm making a request, they're probably not going to see the patient today. But if it's routine, they'll see the patient tomorrow morning.

**Julio Caunedo:** Oh, yeah. So 24 hours, it is a good.

**Diego Reino:** Yeah. It'll be more, it'll capture more.

**Julio Caunedo:** Yeah. Okay. Yeah, but we don't need 48 hours or 32 hours.

**Diego Reino:** Nah, nah. I don't think so.

**Julio Caunedo:** Okay. Okay. Okay.

### The clinician's side before the administrative side

**Julio Caunedo:** Okay. So basically, for this marketplace team, this is what you are looking for more than the, because I mean, that is another aspect to it, right? The hospitals and this admin thing that I was doing here, you know, the clinician network, the full thing.

**Diego Reino:** Yeah. That to me, all of this stuff here is more, I envision more an administrative.

**Julio Caunedo:** Yeah, it is.

**Diego Reino:** Dashboard. And actually, that feels very much like just internal to Intercept, where we're using this, not really them. We're using this and saying, "We need a nurse that is going to cover these three hospitals next Thursday," right? And you can put out a request and you can make a request to people who are, quote-unquote, "available" within the schedule, and you can make that request to those three nurses, okay? That is an administrative function.

**Julio Caunedo:** So you are looking to have all these administration, administrative functions fully, 100%, or more what we discussed now that is in the clinician side kind of interaction?

**Diego Reino:** Everything that we just discussed, I think, is a clinical interaction.

**Julio Caunedo:** Yeah. And that's what you are looking for more than the admin.

**Diego Reino:** Correct.

**Julio Caunedo:** Yeah. Okay. Because I was focused on the admin side.

### Walking through the prototype

**Diego Reino:** Yeah, yeah. Let me just see now, because now let me just get back to this. How did you get to that now again?

**Julio Caunedo:** You need to go to, let me sign out here. You need to go to Johanna, Johanna Smith, right? And then you have to click on any patient. And when you are in any patient, then you see request specialist.

**Diego Reino:** Request specialist, yeah. I can get there, but you were just looking at another window. Let me see.

**Julio Caunedo:** Oh, okay. Yeah, you need to go to marketplace.

**Diego Reino:** Oh, that's what I'm looking at. So Johanna Smith, so monitoring Johanna Smith marketplace, yeah. Okay, yeah. Yeah, to me, all of this, all of this, like 33 requests across five hospitals, I would label this differently. Because this, for instance, like the hospital.

**Julio Caunedo:** Yeah. And if you go, if you log out.

**Diego Reino:** Actually, this also applies. This applies. This applies because you might find a situation where a hospital might be requiring, might be requesting a cardiologist to cover for a week. So this still applies. This still applies.

**Julio Caunedo:** Yeah. And what I think is missing here, it is if I am Johanna, I would like to see very clearly that Alliance Community Hospital, it is looking somebody like me for next week, right? So I can, I was thinking that maybe it's an inbox or even here or can be part of the inbox here in the clinician, right? But yeah, that I can accept that whatever the hospital it is requesting, right? And then me as a clinician say, "Okay, I'm going to accept this request and book," basically.

**Diego Reino:** Yeah.

**Julio Caunedo:** And if you go back, if you sign out in Johanna, you sign out and you go to NICE as a user that is a client administrator, it is more like the hospital. Right? Side, a hospital doing all this, you know? Now it's empty, but if you see the sidebar, have a lot of more stuff, you know?

**Diego Reino:** Right. Yeah. Okay. I gotcha. So that's Nancy.

### Integrated and less integrated units

**Diego Reino:** So, okay. Yeah, I think yeah, the question is, can we create like this amount of integration that we have here that we're demonstrating, this amount of integration is to some degree limited, correct? This is a, let me re-explain. This is a high degree of integration. In order to gather the information that we're seeing on this screen right now, it requires a lot of integration, right? So this is good for environments like the ICU and the emergency department where we can making, again, if I'm thinking about the marketplace, I'm thinking about a system that has 50 or 100 hospitals, and maybe you can envision a scenario where those 50 or 100 hospitals have this level of integration for us to capture all of this data in this way in those two environments, right? In those 100 hospitals, maybe you can get the emergency departments to be all integrated.

You can get the ICUs to be all integrated, okay? But what happens when you move to a less monitored environment? Like let's say you go into a regular floor bed, and on that regular floor bed, this patient was admitted with DKA. And once the patient goes to the floor, the patient still has DKA and the patient is not responding well to treatment, and you're asking for a specialist consult for an endocrinologist. Now, we may not have all of the floor beds in the hospital integrated into the system. So how do we create an environment where there's less information there's less information, but you still are able to generate a consult to that specialist that is across the country from the application in an Uber type of an environment?

**Julio Caunedo:** With patient context information, right? Because at the end, the other side needs to see what the patient, I mean, see the patient chart, right?

**Diego Reino:** Yeah. Yeah. I guess for example,

**Julio Caunedo:** the APIC or any other applications, you can share a link of the patient chart with another clinician. So basically, if they belong to a hospital network and the entire hospital network is using, for example, APIC, they will not be able to see the patient information in Intercept Live. But when you send a request, you can attach a link of APIC or any other application in that request so they can see the patient information, right?

**Diego Reino:** Yeah. Yeah, I'm just, I'm thinking yeah, I mean, the only real yeah, I guess we need to be able we need to think I have to think about this a little bit because I can't figure it out right now, but we need to think about the patient context. And when we're delivering the patient context, like I think the way that this becomes useful from a marketplace environment is for people to be able to use it from their smart devices. But they also, like there has to be I'm just thinking, how do we do this in an environment where it's not an ICU, it's not an emergency department, and on the floor, there may be cameras in the room or it might be a cart?

Just thinking about the workflow there of how we execute on this and how we need to build the software to coordinate with the hardware, with limitations of information and limitation of integration, right? Because you may not have integrated regular floor beds. You might have integrated ICU, integrated emergency department, but on the floor, there may be limitations to the amount of integration that exists. And so Intercept Live might behave as the medium to communicate and to generate notifications and to generate the consult request and to identify the physician who is accepting the consult.

But then if this is a non-monitored bed or non-integrated bed, maybe Intercept Live has to have the ability to create an entryway for that person into Epic, right, where they may gather more information within Epic for this patient, even if that patient is not like if in other words, if all the integration is not there for a regular floor bed, right? That is the ideal situation, that every bed is fully integrated, all of the interfaces exist, pharmacy interface, all the interfaces are there, right? Because this is more of a deployment conversation, which we really haven't had in the bigger picture, right? Like in order to access all the information exactly as we're looking at it, right, on this screen, there's a lot of integration there.

And this is all FHIR, which I'm not that familiar with is what we're thinking, but.

**Julio Caunedo:** Yeah, but FHIR also has a lot of limitations, right?

**Diego Reino:** Yeah.

**Julio Caunedo:** Because I worked a few years ago with a team trying to create like an EMR, like an agnostic, and was not all data, it isn't FHIR, right?

**Diego Reino:** I'm sorry, what is FHIR?

**Julio Caunedo:** Hmm?

**Diego Reino:** What is FHIR?

**Julio Caunedo:** FHR, something like that, that is have a patient information data, like a chart that is not doesn't belong to a specific application.

**Diego Reino:** So it's like an open source thing?

**Julio Caunedo:** Yeah. I believe it's FHIR.

**Diego Reino:** FHIR, yeah. I can give you the exact.

**Julio Caunedo:** Yeah, I believe it's FHIR.

**Diego Reino:** Right, FHIR, which is Fast Healthcare Interoperability Resources. Yeah, it's primarily based off of web APIs. I think that's the main thing. And it standardizes the format of how data is coming across.

**Julio Caunedo:** Okay. HL, it's like an HL, it's like a basically, it's an interface standard.

**Diego Reino:** Yeah.

**Julio Caunedo:** Okay.

**Diego Reino:** But if you but that's what I'm thinking a little bit, right? Like in a fully we need to think about this in a fully integrated environment, but also in a less integrated environment within the same hospital. Because you might Emily Carter might is an ICU patient, and you're getting all of this information. And if you're requesting this information from the marketplace, if you're requesting a consult from the marketplace, it's easier for them to access all of this information that's coming across for them to be able to complete a consult without even going into the EMR, right?

They can see the patient, they have all of the data, they have all of the history, right? Because they're going to be able to see a summary of what's happened to the patient during the hospitalization. All the same thing that we can see, they'll be able to see clinically. So they don't even need to access the EMR. They can do the whole consult in the Intercept Live application. They can even do it on their phone and send it back and done. But in an environment where all of this interfacing doesn't exist, what is going to be our mechanism? Now, a camera is fine.

That's easy. We'll have hardware either in the room or carts, and they'll be able to access. They'll be able to call that wherever the patient exists on the floor. They're on floor three, bed 311 in the medical surgical unit. They'll be able to call the cart that is located next to the patient, okay?

### Carts and room cameras

**Julio Caunedo:** Deal, when you say a cart, what that means?

**Diego Reino:** A cart, like.

**Julio Caunedo:** A car with a camera.

**Diego Reino:** Like a camera on wheels that the bedside staff will put, will park it in front of the patient, right? Where can I find a picture of a cart? Does that make sense? It looks like a.

**Julio Caunedo:** Yeah, it is like a mobile camera. And each room has one of those cameras, or the camera, it is you move from room to room.

**Diego Reino:** So the cart is intended to be able to have one cart for many rooms.

**Julio Caunedo:** Exactly.

**Diego Reino:** So you can move it from room to room. So that is one way, okay? Another way, which is what is happening more and more and more and more, is that every single room has its own camera. So that's easy, right? That's easy because the devices will be integrated into all the cameras, and then the consultant can just log into that patient's room.

**Julio Caunedo:** So for this deal, sorry, for this deal, when you say video consult, when you initiate this, there could be two cameras available that maybe you need to choose one or.

**Diego Reino:** If there's a cart, you mean?

**Julio Caunedo:** Yeah, you have the room camera and you have the cart camera. If you initiate a video consult with the patient, maybe it is two cameras available at that moment. You need to be able to choose the camera, right? You want to.

**Diego Reino:** Oh, yes. Yes. So if the patient has a fit so that is true. You're correct. Because we see that in today's environment as well. So because we have a cart and we have cameras inside of every room, and so the physician has to select whether they want to use the fixed device that's in the room or they want to use the rolling camera. And Israel uses both every day because when we're making rounds, when we're making rounds seeing the patient, he's using the cart because it's easier. You don't have to keep logging on and logging off of each room.

So he just walks around with the team and the team pushes the camera from one room to the next as we're seeing the patient. But after rounds, if he's seeing a patient in the room, he just wants to pop in and see how the patient is doing, he just activates the camera, the fixed camera inside the room so that he doesn't have to ask anybody to move the cart into the room, right?

### Consults in a room without integration

**Diego Reino:** So those are the two ways that it can occur. But I'm thinking in the marketplace environment, the room is not going to be hardwired maybe with a camera. It's going to have a rolling camera. So that's not a problem. Accessing the camera is not a problem. But accessing the data in that room, right? Because now the patient, now the camera's in the room. There's nothing in the room. There's no monitor. There's nothing, right? So there's no data coming out of it that helps create the system that is Intercept Live, right? So what we want to be able to do is to create an environment that is both very high data environment as well as a low data environment where Intercept Live functions as truly a marketplace that identifies the available consultants wherever they are in the world, right?

But the physician at the bedside, right, can still provide a short summary of what is happening with the patient, who the patient is. There's going to be some basic demographic information that we will be able to get from everywhere, right, which is the ADT information, that kind of stuff. Patient is located is a name, location, medical record number, that kind of information can easily be obtained. And then a short synopsis of what is happening, and that can be sent to the marketplace for someone to select. When someone selects it and they want to see the consult, if it's a not integrated environment, then that physician has to get a direct access into the EMR from Intercept Live.

They can directly access the EMR and then complete the consult in that way. So that's, again, I'm just thinking out loud. I'm thinking out loud. There might be a better way, but that might be one thing, but again, in a more integrated environment would look that would look different.

### Ideas for reaching the patient's data

**Israel Villanueva:** So what you can think about is some sort of short-term integration using RPM tools.

**Diego Reino:** Like what?

**Israel Villanueva:** Like, for example, let's say that the person wants to have some basic vital signs and something or the other, right? Respiratory rate, temperature, blah, blah, blah. You could think a scenario in which in those cases, you deploy some RPM tools just temporarily, like some of those automated cuffs, whatever, blah, blah, blah, so that it's Intercept marketplace hardware. That means, let's say, it's available to the unit. Let's say it's available to that WAR unit. When they know that they're going to need a consult, they just put that device on, right? And it's just a one-off.

It just records the blah, blah, blah, and it sends it to the software. It's not continuous monitoring, but it's just like an episodic monitoring. You could think of that. You could do that.

**Diego Reino:** Yeah, that's one way to get vitals, right? But the question becomes like they still have to access the EMR for the rest of the information, right? The medications, the rest of the flow sheet, eyes and nose, the documentation, what people have documented. So they're still going to go to the EMR for information.

**Israel Villanueva:** Yeah. You could think about a custom hardware. You could think about a custom hardware development there. Now you're getting into some hardware, but you can think about a hardware component that's kind of like a cheap version of an E-Connect box, right, that takes the vitals, reads the EMR with computer vision, and sends that, and then puts it back in. That's like a hardware play. I'm just thinking. I'm just throwing stuff around the wall.

**Diego Reino:** No, I'm with you. I'm doing the same. But I kind of like your other idea a little bit more in trying to expand.

**Julio Caunedo:** The RPM?

**Diego Reino:** No, no. Julio, what Israel was saying earlier, and I'm sorry, I know this is a lot of.

**Julio Caunedo:** Brainstorming.

**Diego Reino:** Yeah, flight of ideas. But I'm just thinking again, in an environment where there's low integration, but we want to be able to deliver the same experience to the consultant that is a thousand miles away, and we want to gain them we only want them to access only the Intercept Live environment, not the EMR, not three different environments, right? So if Intercept Live is integrated within the hospital where the patient is located, and maybe there are no vital signs integrations, maybe there's not this, there's not that, but maybe what is the ability of this screen scraping function to be able to create a summary of information, almost a replication of kind of summary of information that can be passed along to the marketplace physician who's going to be receiving it on that side so that they can see all of the information and then without having to access the EMR, but just stay within the Intercept Live environment.

**Israel Villanueva:** So you can think of that Intercept Live as a dot, an optional module within it, right, that lives on the hospital intranet, right? So it's behind their firewall, right? And let's say the clinician wants information. It just requests that to read the EMR and send that information. And then when Intercept when on the other side, the clinician makes their note, it sends it to Dot, who then puts it in. But Dot lives on the hospital network. It does not live on our network. So that also places the CMIOs and their fiefdoms.

**Diego Reino:** So I mean, what you're describing is something similar to Ask Intercept Live, but it is behind their firewall that can give them a summary of information.

**Israel Villanueva:** It gives them control. It gives them control and will placate it will solve the problem of not having an integration with the EMR, not having credentials, right? It would just be it could just be on their internal network with very limited read, write, or bidirectional information flow to the outside.

**Diego Reino:** Yeah.

**Julio Caunedo:** Did you track that? Does that make any sense?

**Diego Reino:** Yeah. And maybe it is read-only, Israel.

**Julio Caunedo:** Maybe it's just read-only. Exactly. And the right when the answer or whatever it is provided by that remote clinician, it is done or documented in Intercept Live, right? Yes.

**Diego Reino:** And that needs to be documented as well in the EMR?

**Julio Caunedo:** Well, I think it would depend on the scenario.

**Diego Reino:** It would have to be just it would have to that has to be able to be pushed back to the EMR. I don't think that the physician, the remote physician in the marketplace, will be able to access the EMR. Intercept Live has to be the safe playground environment, right? Because logistically, even though I work for HCA, okay? Even though I work for an HCA hospital in Boca Raton, if there's another HCA hospital in Seattle, it's a totally different level of EMR credentials. It might even be a different EMR, although I think HCA is all the same EMR, but it might be even a different version of the same EMR.

It's not going to be the same credentials. So because every hospital gives specific access and credentials to their own EMR, even if it's part of the same healthcare system, right? So what I'm thinking is how does Intercept Live live in the middle where all the data where the patient is located, the data of where the patient is located can live in Intercept Live the way we have it here with different degrees of integration, of course. If it's high integration environment, then all the data is coming across exactly as we've designed it today. If it's a low integration environment, how do we recreate through screen capture, how do we recreate that in the Intercept Live environment so that that's in the middle? Now, on the other side, there is the consultant that is within the same system far away, and they're going to access that information.

They're going to see all the information that's clinically relevant to them to make a decision and then enter it into Intercept Live. And Intercept Live is already integrated and pushing back into the receiving side, right, without the physician that is remotely to need to have EMR credentials in the receiving side because they're only accessing Intercept Live.

**Julio Caunedo:** Yeah. Yeah. That is a technical issue to resolve, a challenge. That would be a challenge.

**Diego Reino:** Yeah, yeah. Yeah.

**Julio Caunedo:** Can be done. It can be done in many scenarios, and another one will be not possible.

**Diego Reino:** Yeah.

### Starting with people where needed

**Israel Villanueva:** The other thing to also think about is that, I mean, healthcare is very used to inefficient workflows. And I know that the three of us here really want to make this sophisticated and slick and 22nd century, but don't underestimate the willingness of people to just throw labor and labor hours and people power into this flow to overcome these logistical challenges. I mean, it may just wind up with it. We may need to have good old-fashioned humans do this, right, as a bridge because of the regulatory barriers and because of the computer issues. I mean, the point is anything would be an improvement over the current state.

So even a hybrid solution that still employs or uses some of the wonky clinical workflows will still be better than the current state.

**Diego Reino:** Yeah. No, I think so. Yeah. I mean, perfect is the enemy of good. And so we want to continue making progress.

### Next for the marketplace

**Diego Reino:** So I mean, I think this is good. I think this is very good for highly integrated environments and how to request how to request consults. I think we just need to add those consultants that I mentioned for no reason other than to demonstrate the purpose of creating access to highly specialized people. And that is the purpose of this marketplace environment is to be able to access specialty care that you otherwise would not have access to. And it helps drive the point even within a major health system like the HCA. Anyway, I think this is very good.

**Julio Caunedo:** Okay.

**Diego Reino:** Is there anything else you wanted to say, Julio?

**Julio Caunedo:** No. So what I'm going to focus right now, it is basically create this flow. I think I'm going to move this to a model instead of this, but create the entire flow of this and see the hold on.

**Diego Reino:** Oh, wow.

**Julio Caunedo:** My dog was barking.

**Diego Reino:** Oh, yeah.

**Julio Caunedo:** How would be the communication, the back and forth, the request, the answer, and how you will receive that? And then maybe we need to add something here for that.

### Family updates

**Diego Reino:** Yeah. So I just saw the family updates. I think that's really good. Did you see that, Israel?

**Julio Caunedo:** Yeah, I'm seeing it. Yeah.

**Diego Reino:** I think that's good. You can just send the update. That's really good. So the one thing so it sends it as an SMS text or yeah, right?

**Julio Caunedo:** Yeah.

**Diego Reino:** Perfect.

### Shared protocol dashboards (SAT/SBT)

**Diego Reino:** So the one thing we have to work on is we talked about it when we were in Fort Lauderdale, to create I don't know that I don't think I've seen it, but to create specific a workflow dashboard. Remember when we were talking about that?

**Julio Caunedo:** An algorithm or a checklist or?

**Diego Reino:** Yeah. What was the one that we were just talking about, Israel?

**Israel Villanueva:** I think the one that comes to mind that's very common can be either highly acute or very non-acute is hyponatremia. I think.

**Diego Reino:** Right.

**Julio Caunedo:** Yeah. I think that was one of the ones, wasn't it? Hyponatremia.

**Diego Reino:** Well, but there's one Lisa May just sent us the New England Journal publication. Was it New England Journal or JAMA? I can't remember now. She just sent this to us. What was the damn workflow?

**Julio Caunedo:** It wasn't sepsis, was it?

**Diego Reino:** Was it sepsis? No. No. Oh, okay. It was this. The teach cluster. Hold on. Oh. So it was for spontaneous awakening and breathing trials and monitoring adherence. Okay. Can I ask so Israel, what do you think it's called the teach cluster randomized trial?

**Julio Caunedo:** Oh, I'm pulling it up.

**Diego Reino:** Telehealth to support coordinated spontaneous awakening and breathing trials and invasive ventilation. So you want to think through, Israel, 5 or 10 different 5 or 10 different scenarios that are algorithms, hyponatremia, or hyperglycemia, things that require significant back and forth, stepwise conversation between the bedside.

**Julio Caunedo:** It doesn't have to be particularly sexy, right? It just has to be common and routine and burdensome.

**Diego Reino:** Yeah. It doesn't have to be sexy. I mean, I think this spontaneous breathing trial, right, there's an algorithm. I can't get access to the algorithm.

**Israel Villanueva:** Okay. We need access to the actual PDF. I pull up that. I looked at it and it's asking me for an institution. I don't have I mean, I think I might, but I don't I have privileges.

**Diego Reino:** I was able to open it. Hold on.

**Israel Villanueva:** Probably because you were at Tampa General and you're probably logged in. When I'm on my Intercept computer, it's just giving me the abstract. It's not giving me the whole page.

**Diego Reino:** Right. So here's the point is that within this paper, within this paper, there's an algorithm, a multidisciplinary dashboard checklist that they used. Okay? So what I think would be useful for Julio is for us to think about 5 or 10 different clinical scenarios that have algorithms like this that are multidisciplinary in nature and are amenable to kind of a checklist environment, right, like this SAT/SBT thing as an example where virtual clinicians are contributing and are adding to the checklist as well as the bedside providers that creates this sort of jointed one-team environment with these checklists.

And then once we have the clinical scenarios and what the checklists look like, then Julio can just build it.

**Israel Villanueva:** Okay. This is one. Hyponatremia is the other one. The other one is just permission to use the central line. You know how many times I get pain at night? Can you look at the X-ray? The radiologist's report is not there, right?

**Diego Reino:** Okay.

**Julio Caunedo:** The other one is so permission to line clearance. That's another very common time suck, right? I mean, it's not sexy, but.

**Diego Reino:** But that's not really a multidisciplinary.

**Israel Villanueva:** It kind of is because it's like you need to know when the film was done, when the film was uploaded to PACS, when it's available for you to review, then you have to review it, then you have to write an order, right? So it's not sexy, but it's common, and it's labor-intensive.

**Diego Reino:** Okay. Maybe we're thinking different things.

**Julio Caunedo:** All right. You're thinking about more like a nursing RT, maybe a swallow valve.

**Diego Reino:** No, no. I'm thinking about things that look like I'm thinking about things like sepsis three and six-hour bundles, right?

**Julio Caunedo:** Yeah.

**Diego Reino:** As an example, that is something that requires input from a variety of people, and there has to be a central monitoring system that is monitoring the actions that are taking place. We already have it. We already have it for sepsis, right? But this SAT/SBT, for instance, if the bedside RT does the SAT or sorry, the SBT, right, and they put in their results, they're putting it into this little mini dashboard of SAT/SBT, right? That is a mini dashboard within the entire dashboard. And that part is completed. And if they haven't done the SBT, it creates a notification that says the SBT has to be done.

It sends a message, right? It keeps everybody on track. That's where I think this makes sense. I can't access this, but I looked at this article previously. If you look at it in detail, it gives you all of the checkpoints where someone is supposed to be entering in data in order to complete the task. And it may be occurring over several hours. And so you can envision a scenario where the bedside and the physician, instead of having so much conversation back and forth, you're just putting the data into the platform, into this mini dashboard of SAT/SBT, right?

For the nurse, right, there may be a nurse entry that just says, "Shut off the sedation," right, at 1900 hours or 0700 hours. And it timestamps it, right? And then the respiratory technologist might say, "Started the SBT," and puts in the vent weaning parameters into the system, right? And then there might be a section for you to review all of it and to review a chest X-ray. And then there's an order to extubate the patient, right? That might all be part of this mini workflow in the system.

**Julio Caunedo:** Okay.

**Diego Reino:** Does that make sense? I think we need a list of these things and how do we expand on that. That's where I think we really see the sort of that's where we will see a lot of the back and forth contribution between virtual and bedside into a central location within specific workflows.

**Julio Caunedo:** Okay. Let me think.

**Diego Reino:** If you can think of just look at this paper. And once you look at the paper, you'll start to think of clinical scenarios and workflows that we might build. And then once we kind of put them all together, then it'll be easier for Julio to just sort of enter it into the system. But anyway, we're way over time.

### Close

**Diego Reino:** Julio, anything else?

**Julio Caunedo:** No. Yeah. So I will work summarizing. I will work in the marketplace, the flow for the clinician within the clinician workspace.

**Diego Reino:** I have to take this call. I'll be right back.

**Julio Caunedo:** And yeah, and your input on that.

**Diego Reino:** We'll start doing all that.

**Julio Caunedo:** Okay. Yeah, that's it, I believe. Right.

**Diego Reino:** All right. Julio, thanks so much. Have a happy New Year.

**Julio Caunedo:** Happy New Year.

**Diego Reino:** Thanks all.

**Julio Caunedo:** Happy New Year.

**Diego Reino:** Thank you.

**Julio Caunedo:** Bye-bye.

**Diego Reino:** Happy New Year.

**Julio Caunedo:** Bye.

**Diego Reino:** Israel, Happy New Year.

**Julio Caunedo:** Happy New Year.

**Diego Reino:** Take care.

**Julio Caunedo:** Bye-bye.

**Diego Reino:** Bye.

**Julio Caunedo:** Bye.
