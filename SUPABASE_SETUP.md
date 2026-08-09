# Supabase Setup Guide

This guide will help you configure a new Supabase project for **FinDash**.

## 1. Create a Supabase Project

1. Go to [database.new](https://database.new) and sign in or create an account.
2. Create a new project. Name it "FinDash" or any name of your choice.
3. Wait a few minutes for the database to provision.

## 2. Configure Environment Variables

1. Go to **Project Settings** (the gear icon on the left).
2. Go to **API**.
3. Under **Project URL**, copy your `URL`.
4. Under **Project API Keys**, copy your `anon` `public` key.
5. In the root of your FinDash project, create a file named `.env` (or copy `.env.example` if it exists).
6. Add the values you copied:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key