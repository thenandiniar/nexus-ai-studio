# Static demo publishing
The application uses HashRouter and relative Vite assets so deep links work under the repository path. Build with npm run build:demo in frontend. Only frontend/web-dist belongs in the Pages artifact. Test locally with node demo.mjs. The Windows build stays in frontend/dist.

After owner approval, create the reviewed public repository, configure Settings → Pages → GitHub Actions, and push the clean reviewed snapshot to main. Review Studio checks and Pages under Actions. The Pages workflow builds and tests the isolated demo before uploading the artifact. Verify the actual deployment in a clean browser, including a nested route refresh and reset. Only then add the URL to README and repository metadata.

For future approved updates on the clean publication checkout, inspect git status, run the tests, git add only reviewed paths, git diff --cached --check, git commit -m "Update studio" and git push origin main. To roll back use git revert on the problematic public commit followed by a reviewed push. Disable the workflow and unpublish in Settings → Pages to suspend hosting. Never merge private local history into the publication checkout.
