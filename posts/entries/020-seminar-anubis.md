---
title: Anubis, Containers, & Kubernetes
date: 2025-09-19
tags: [notes, cs]
author: R
location: Warren Weaver Hall, NYU, New York, NY
---

> BUGS $\times$ Anubis - "Anubis, Containers, & Open Source" (2025-09-19)
> Organized using AI tools.

## Anubis

For an NYU Tandon student, Anubis is where you go to open the Cloud IDE for a CS course. You sign in with NYU SSO and the workspace is already set up. The autograder checks the code you submit, much like a CI pipeline. It's an open-source learning management system, with roles for students, TAs and professors. About 2,000 Tandon students use it.

One figure in the talk was a little hard to picture. On February 7, 2023, there were about 366 Cloud IDEs open and roughly 3,000 containers running. To get a sense of the count, take apart one student's workspace.

## The IDE pod

Kubernetes groups the containers for a workspace into a **pod**. The example in the talk used the following pieces.

- An init container clones the course repo and fixes its permissions. It finishes before the editor starts.
- Theia provides the web editor and shell.
- An autosave sidecar handles background sync and saves.
- The newer setup adds a rootless `dockerd` sidecar for Docker inside the IDE.

Containers in the same pod share a network. The editor can therefore reach its sidecars on `localhost`. For the home directory the example mounts NFS storage at `/home/anubis`. Files on that volume can survive a replacement of the editor container.

## The rest of the cluster

Anubis has other services alongside the IDEs. A service can run in several containers at once.

## Kubernetes stack (how Anubis runs)
- **Kubernetes (k8s)** manages containers on multiple machines it calls nodes. You can plug in CNI for networking and the Container Storage Interface (CSI) for storage.
- Anubis uses Helm to package the configuration. An installation also needs image hosting, SSO, a cache and a database.
- A pod groups containers that Kubernetes manages together. It can use volumes, ConfigMaps and Secrets.
- The runtime path on a node runs through `kubelet → containerd (CRI) → containers`.

## Why containers? (OSS & security)
- A container packages an app with all its dependencies so it runs the same way on different machines.
- You can control how much of the machine's resources a container gets with cgroups and it's pretty easy to split an app up into microservices and connect them using CNI.
- Containers help isolate their contents from the rest of the system. The slide used the phrase "Linux starts in a container." Skipping containers alone doesn't guarantee a speedup.

In my [notes on setting up a Linux server](post.html?id=014-server), I had to fetch Python wheels for the right build and copy them to a machine with no internet access. The Anubis init container also prepares the course repo before the editor starts.

## “The Cloud” (framing from the talk)
- The talk described the cloud as physical servers on which you rent VMs. Code can create and destroy VMs as demand changes.
- Virtual machines and containers isolate workloads in similar ways. For many workloads, containers use far fewer resources.

## Open source

NYU Tandon CSE funds Anubis. The talk made clear that it wasn't a startup and wouldn't be monetized. Students have contributed many small changes, and people in OSIRIS Lab have looked through the public code for security issues.

Course forums for questions and announcements were on the roadmap, along the lines of Campuswire or Piazza. Another idea was to integrate Mayat, which fingerprints code using its abstract syntax tree to help detect plagiarism.

John Cunniff created and maintains Anubis. He's an NYU alum and former OSIRIS Lab president. His bio listed him as a senior engineer and partner at Vola Dynamics. The reading list included Liz Rice, Jess Frazelle and Jérôme Petazzoni. For Go code, the talk named runC, containerd and Kubernetes.
