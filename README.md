# PharmaCare Unified Project

## Overview
This project merges:
1. Authentication & User Profile System
2. Medicine E-Commerce System
3. Admin Management Dashboard

## Final Architecture

- app/controllers
- app/models
- app/views
- core
- config
- database
- public

## Features
- User Registration/Login
- Medicine Browsing
- Cart & Checkout
- Order Management
- Admin Dashboard
- Category Management
- API Controllers

## Setup

### Requirements
- PHP 8+
- MySQL
- Apache / XAMPP

### Database
Import:
- database/schema.sql
- config/schema.sql

Update:
config/database.php

### Run
Place project inside:
htdocs/Merged_PharmaCare_Project

Open:
http://localhost/Merged_PharmaCare_Project

## Merge Strategy
- Authentication system integrated into app/controllers/auth
- Shopping module integrated into app/controllers/shop
- Admin system integrated into app/controllers/admin
- Shared configs moved into config/
- Shared assets moved into public/

## Notes
Some duplicated model names (Medicine, User, Category) were separated into module-specific folders to avoid collisions.
