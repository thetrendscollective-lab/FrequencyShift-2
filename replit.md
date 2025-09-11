# Frequency Shift

## Overview

Frequency Shift is a subscription-based audio tuning application that helps musicians, producers, sound healers, and frequency enthusiasts move away from the conventional 440Hz tuning standard to more harmonious frequencies like 432Hz, 444Hz, and the sacred Solfeggio frequencies. The app provides instrument tuning, audio retuning capabilities, music creation tools, and educational content about the effects of different frequencies on well-being.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for client-side routing with authentication-based route protection
- **UI Components**: Radix UI primitives with shadcn/ui design system and Tailwind CSS for styling
- **State Management**: TanStack Query for server state management and caching
- **Audio Processing**: Web Audio API for real-time frequency detection, tuning, and audio playback

### Backend Architecture
- **Runtime**: Node.js with Express.js REST API
- **Language**: TypeScript with ES modules
- **Authentication**: Email/password authentication with secure session management
- **Session Management**: Express sessions with PostgreSQL storage
- **File Processing**: Audio processing utilities for frequency shifting (mock implementation ready for real audio libraries)

### Database Schema
- **ORM**: Drizzle ORM with PostgreSQL
- **Core Tables**:
  - `users`: User profiles with Stripe integration and subscription tiers
  - `audioFiles`: Uploaded audio files with processing status and frequency metadata
  - `usageTracking`: Monthly usage limits by user and action type
  - `sessions`: Session storage for authentication

### Subscription Tiers
- **Free**: Landing page access only
- **Basic ($2.99)**: Education content, basic tuner (432Hz, 444Hz), 5 song retunes/month
- **Pro ($9.99)**: Full Solfeggio access, 50 retunes/month, advanced recording features
- **Studio ($19.99)**: Unlimited retunes, custom frequencies, priority processing

### Audio Features
- **Tuner**: Real-time microphone input with frequency detection and visual tuning feedback
- **Retuner**: Upload and convert audio files between different tuning frequencies
- **Education**: Interactive frequency comparison with audio samples and benefits information
- **Frequency Player**: Generate and play pure frequency tones for comparison

## External Dependencies

### Payment Processing
- **Stripe**: Complete payment infrastructure with subscription management, customer portal, and webhook handling for subscription state changes

### Database & Infrastructure
- **Neon Database**: Serverless PostgreSQL with connection pooling
- **Replit**: Development environment with integrated object storage and infrastructure

### Audio Processing
- **Web Audio API**: Browser-native audio processing for real-time frequency detection and playback
- **File Upload**: Uppy.js for drag-and-drop audio file uploads with progress tracking
- **Future Integration**: Ready for SoundTouch.js or similar libraries for actual pitch shifting

### UI & Styling
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **Radix UI**: Accessible component primitives for complex interactions
- **Lucide React**: Icon library for consistent visual elements

### Development Tools
- **TypeScript**: End-to-end type safety across client and server
- **Vite**: Fast development server with HMR and optimized production builds
- **Drizzle Kit**: Database migrations and schema management