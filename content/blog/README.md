# Contributing a Blog Post

Thank you for your interest in contributing to the OpenEverest blog! We welcome posts from the community about database management, Kubernetes, DevOps, tutorials, and experiences using OpenEverest.

## Submission Process

To contribute a blog post:

1. **Fork the repository** at [github.com/openeverest/openeverest.github.io](https://github.com/openeverest/openeverest.github.io)
2. **Create your blog post** following the structure below
3. **Submit a pull request** with your changes
4. **Wait for review** - our team will review and provide feedback

## Before You Write a Blog

First, add yourself to the list of authors:

```bash
hugo new authors/$your_github_handle
```

This will create a folder at `content/authors/$your_github_handle/` with:
- `index.md` - Your author profile
- `avatar.png` - A placeholder avatar image

Edit `content/authors/$your_github_handle/index.md` to add your information:

```yaml
---
title: "Your Full Name"
github: "your_github_handle"
bio: "A brief description about yourself"
avatar: "avatar.png"
---

Optional extended bio in Markdown format...
```

Replace the `avatar.png` with your own image (keep the same filename or update the frontmatter).

## Creating a New Blog Post

Each blog post **must** be in its own folder (page bundle) with an `index.md` file. This allows you to store images and other assets alongside your post.

### Creating Your Post Folder

Create a new folder under `content/blog/` with a descriptive slug:

```
content/blog/your-post-slug/
├── index.md          # Your blog post (required)
├── image1.jpg        # Images used in the post
├── diagram.png       # Other static files
└── attachment.pdf    # Any downloadable files
```

## Required Frontmatter

Every blog post **must** include frontmatter at the top of the `index.md` file with the following fields:

```yaml
---
title: "Your Blog Post Title"
date: 2025-01-15T10:00:00
draft: false
image:
    url: featured-image.jpg
    attribution: https://source-url.com
authors:
 - Your Name
tags:
 - relevant-tag
 - another-tag
summary: A brief one-sentence summary of your post that will appear in the blog list
---
```

### Frontmatter Field Descriptions

- **title**: The title of your blog post (required)
- **date**: Publication date in ISO format (required)
- **draft**: Set to `false` for published posts (required)
- **image.url**: Filename of the featured image in your post folder (optional)
- **image.attribution**: Source URL if using third-party images (optional)
- **authors**: List of author names (required)
- **tags**: Relevant tags for categorization (required)
- **summary**: Brief description shown in blog listings (required)

## Referencing Assets

Since your images and files are in the same folder as `index.md`, use relative paths:

```markdown
![Description](image1.jpg)
[Download PDF](attachment.pdf)
```

## Content Guidelines

- Write in clear, accessible language
- Include code examples when relevant
- Use proper Markdown formatting
- Credit sources and provide attributions for images
- Focus on topics relevant to Everest, databases, or cloud infrastructure

## Example Structure

Here's a complete example of a blog post folder:

```
content/blog/getting-started-with-everest/
├── index.md
├── dashboard-screenshot.png
└── architecture-diagram.svg
```

With `index.md` containing:

```yaml
---
title: "Getting Started with OpenEverest"
date: 2025-01-20T09:00:00
draft: false
image:
    url: dashboard-screenshot.png
    attribution: 
authors:
 - Jane Developer
tags:
 - tutorial
 - getting-started
summary: Learn how to deploy your first database cluster with OpenEverest in under 10 minutes
---

Your blog content here...

![OpenEverest Dashboard](dashboard-screenshot.png)
```

## Installing OpenEverest in a post

Readers run a post's commands long after it is published, so pin every install to the release you tested with.

- **OpenEverest 2.0.0 or later**: install the core chart from OCI, with `--version`. OCI needs no `helm repo add`:

  ```bash
  helm install openeverest oci://ghcr.io/openeverest/charts/openeverest --version <version> \
    --namespace openeverest-system --create-namespace
  ```

  To list the releases, add the Helm repository `https://openeverest.io/openeverest`: `helm repo add openeverest https://openeverest.io/openeverest`, then `helm search repo openeverest/openeverest --versions`. Readers who already have a repository named `openeverest` for OpenEverest v1 (`https://openeverest.github.io/helm-charts/`) should pick another name, such as `openeverest-v2`, and must not run `helm repo add --force-update` on the old one: that would point their v1 upgrades at v2.
- **OpenEverest 2 previews** (2.0.0-dev.1 to 2.0.0-dev.4, 2.0.0-alpha.1, 2.0.0-alpha.2) are only in `https://openeverest.github.io/helm-charts/`. Pin them with `--version` too, never `--devel` alone, which picks whichever preview sorts highest.
- **OpenEverest 1.x** stays in `https://openeverest.github.io/helm-charts/`.
- Pin provider and plugin charts to a release that works with the OpenEverest version you install.

## Slide decks

A post can present its content as a horizontal deck of cards, one per screen, with the `deck` shortcodes. See `content/blog/openeverest-v2-alpha-1-in-six-cards/index.md` for a complete example.

```text
{{</* deck label="What's new" */>}}
{{</* deck/card id="monitoring" nav="Monitoring" kicker="Monitoring" title="…" docs="https://…" */>}}
Markdown pitch.

{{</* deck/visual */>}}
{{</* deck/shot src="screenshot.png" alt="…" caption="…" /*/>}}
{{</* /deck/visual */>}}

{{</* deck/example */>}}
{{</* deck/code name="YAML" lang="yaml" note="…" */>}}
kind: Example
{{</* /deck/code */>}}
{{</* /deck/example */>}}
{{</* /deck/card */>}}
{{</* /deck */>}}
```

| Shortcode | Use |
| --- | --- |
| `deck/card` | One card. `cover="true"` centres it as a title card. |
| `deck/visual` | The demo shown when a reader selects **View demo**. |
| `deck/example`, `deck/code` | The code behind the **View example** button, one tab per `deck/code`. |
| `deck/shot`, `deck/spot` | A framed screenshot from the post's folder, with optional numbered notes at `x`/`y` percent. |
| `deck/term` | A terminal transcript with optional replay. Lines starting with `$ ` are commands; `[[text]]` is highlighted. |
| `deck/switcher`, `deck/option` | Tabs that swap between several demos. |

Paste real output into `deck/term`. Readers reach a card directly with `#<id>`, and without JavaScript every card and example is still shown.

## Questions?

If you have questions about contributing, please open an issue in the repository or reach out to the OpenEverest community.

We look forward to your contribution!