import { useState, useEffect } from 'react';
import { useAppStore } from '../../stores/appStore';
import {
  getGitHubToken,
  saveGitHubToken,
  validateToken,
  createGitHubIssue,
  buildIssueBody,
  REPO_OWNER,
  REPO_NAME,
} from '../../services/github';
import Modal from './Modal';

export default function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [tokenReady, setTokenReady] = useState(null); // null = loading, true/false
  const [showSetup, setShowSetup] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [validating, setValidating] = useState(false);

  const [type, setType] = useState('bug');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null); // holds the issue URL on success

  const user = useAppStore(s => s.user);
  const showToast = useAppStore(s => s.showToast);

  // Check if token is configured when modal opens
  useEffect(() => {
    if (open) {
      getGitHubToken().then(token => {
        setTokenReady(!!token);
        setShowSetup(!token);
      });
    }
  }, [open]);

  function handleClose() {
    setOpen(false);
    setShowSetup(false);
    setTokenInput('');
    setType('bug');
    setTitle('');
    setDescription('');
    setSubmitting(false);
    setSubmitted(null);
  }

  async function handleSaveToken() {
    if (!tokenInput.trim()) return;
    setValidating(true);
    try {
      const valid = await validateToken(tokenInput.trim());
      if (!valid) {
        showToast('Invalid token — make sure it has Issues access to the repo', 'error');
        setValidating(false);
        return;
      }
      await saveGitHubToken(tokenInput.trim());
      setTokenReady(true);
      setShowSetup(false);
      setTokenInput('');
      showToast('GitHub token saved successfully', 'success');
    } catch (e) {
      showToast('Failed to save token: ' + e.message, 'error');
    }
    setValidating(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      showToast('Please fill in both title and description', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const reporter = user?.name || user?.email || 'Anonymous Shopify employee';
      const body = buildIssueBody({ type, description: description.trim(), reporter });
      const labels = type === 'bug' ? ['bug'] : ['enhancement'];

      const issue = await createGitHubIssue({
        title: title.trim(),
        body,
        labels,
      });

      setSubmitted(issue.html_url);
      showToast('Issue created successfully!', 'success');
    } catch (e) {
      showToast('Failed to create issue: ' + e.message, 'error');
    }
    setSubmitting(false);
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full bg-primary-600 hover:bg-primary-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center group"
        title="Report issue or request feature"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="absolute right-full mr-3 px-2.5 py-1 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          Feedback
        </span>
      </button>

      {/* Modal */}
      <Modal open={open} onClose={handleClose} title="Send Feedback" wide>
        {/* Success state */}
        {submitted ? (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-2">Issue Created!</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Your feedback has been submitted as a GitHub issue.
            </p>
            <a
              href={submitted}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
              View on GitHub
            </a>
            <div className="mt-4">
              <button onClick={handleClose} className="px-4 py-2 text-sm bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors">
                Close
              </button>
            </div>
          </div>
        ) : showSetup ? (
          /* Token setup */
          <div>
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 mb-5">
              <div className="flex gap-3">
                <svg className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.072 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-300">One-time setup required</p>
                  <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                    A GitHub Personal Access Token is needed to create issues. This only needs to be done once — all site visitors will be able to submit feedback after setup.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">GitHub Personal Access Token</label>
                <input
                  type="password"
                  value={tokenInput}
                  onChange={e => setTokenInput(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxx or github_pat_xxxx"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                />
              </div>

              <details className="text-xs text-gray-500 dark:text-gray-400">
                <summary className="cursor-pointer hover:text-gray-700 dark:hover:text-gray-300 font-medium">How to create a token</summary>
                <ol className="mt-2 ml-4 space-y-1 list-decimal">
                  <li>Go to <a href="https://github.com/settings/tokens?type=beta" target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">GitHub Fine-grained tokens</a></li>
                  <li>Click <strong>Generate new token</strong></li>
                  <li>Set name to <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">talent-scout-feedback</code></li>
                  <li>Under <strong>Repository access</strong>, select "Only select repositories" and pick <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">{REPO_OWNER}/{REPO_NAME}</code></li>
                  <li>Under <strong>Permissions → Repository permissions</strong>, set <strong>Issues</strong> to "Read and write"</li>
                  <li>Click <strong>Generate token</strong> and paste it above</li>
                </ol>
              </details>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSaveToken}
                  disabled={!tokenInput.trim() || validating}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
                >
                  {validating ? 'Validating...' : 'Save Token'}
                </button>
                {tokenReady !== null && (
                  <button
                    onClick={() => setShowSetup(false)}
                    className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Feedback form */
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type selector */}
            <div>
              <label className="block text-sm font-medium mb-2">What kind of feedback?</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setType('bug')}
                  className={`flex-1 flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                    type === 'bug'
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <span className="text-lg">🐛</span>
                  Bug Report
                </button>
                <button
                  type="button"
                  onClick={() => setType('feature')}
                  className={`flex-1 flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                    type === 'feature'
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <span className="text-lg">✨</span>
                  Feature Request
                </button>
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium mb-1.5">Title</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={type === 'bug' ? 'Brief description of the issue...' : 'What feature would you like?'}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium mb-1.5">Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder={type === 'bug' ? 'Steps to reproduce, expected vs actual behavior...' : 'Describe the feature and why it would be useful...'}
                rows={5}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
                required
              />
            </div>

            {/* Reporter info */}
            {user && (
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Submitting as {user.name || user.email}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setShowSetup(true)}
                className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                Update GitHub token
              </button>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      Creating...
                    </>
                  ) : (
                    'Create Issue'
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
