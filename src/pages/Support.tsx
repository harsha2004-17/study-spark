import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { trackEvent } from '@/lib/analytics';

const querySchema = z.object({
  fullName: z.string().trim().min(1, 'Please enter your full name').max(120, 'Please keep your name under 120 characters'),
  email: z.string().trim().email('Please enter a valid email address').max(254, 'Please enter a valid email address'),
  queryType: z.enum([
    'General Question',
    'Technical Issue',
    'Feature Request',
    'Exam Preparation Help',
    'Other',
  ], { errorMap: () => ({ message: 'Please select a query type' }) }),
  message: z.string().trim().min(1, 'Please enter your message').max(4000, 'Please keep your message under 4000 characters'),
});

type QueryFormValues = z.infer<typeof querySchema>;

type FieldErrors = Partial<Record<keyof QueryFormValues, string>>;

export default function Support() {
  const [values, setValues] = useState<QueryFormValues>({
    fullName: '',
    email: '',
    queryType: 'General Question',
    message: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isDirty = useMemo(() => {
    return Boolean(values.fullName || values.email || values.message);
  }, [values.fullName, values.email, values.message]);

  const handleChange = (key: keyof QueryFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setSubmitted(false);
    setSubmitError(null);
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setValues((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const validate = () => {
    const result = querySchema.safeParse(values);
    if (result.success) return true;

    const nextErrors: FieldErrors = {};
    result.error.errors.forEach((err) => {
      const field = err.path[0] as keyof QueryFormValues | undefined;
      if (field) nextErrors[field] = err.message;
    });
    setErrors(nextErrors);
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setSubmitError(null);
    setSubmitted(false);

    if (!validate()) return;

    setSubmitting(true);

    try {
      const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
      const supabaseKey = (
        import.meta.env.VITE_SUPABASE_ANON_KEY ||
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
        ''
      ).trim();

      if (!supabaseUrl || !supabaseKey) {
        setSubmitError('Support service is not configured. Please try again later.');
        return;
      }

      const response = await fetch(`${supabaseUrl}/functions/v1/contact-support`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
        },
        body: JSON.stringify({
          fullName: values.fullName,
          email: values.email,
          queryType: values.queryType,
          message: values.message,
        }),
      });

      if (!response.ok) {
        setSubmitError('We could not send your support message right now. Please try again.');
        return;
      }

      setSubmitted(true);
      trackEvent('contact_form_submitted', { query_type: values.queryType });
      setValues({
        fullName: '',
        email: '',
        queryType: 'General Question',
        message: '',
      });
      setErrors({});
    } catch {
      setSubmitError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <SEO
        title="Contact QuizForge | Customer Support & Feedback Help Center"
        description="Get in touch with QuizForge customer support. Ask questions about AI quiz generation, report technical issues, or share your feedback about our practice platform."
        canonical="https://quizforge.in/support"
      />
      <div className="container mx-auto px-4 py-12 max-w-lg">
        <div className="max-w-xl">
          <h1 className="text-2xl font-semibold text-foreground">Support</h1>
          <p className="mt-1 text-muted-foreground">
            Ask questions, report issues, or request features. We read every message.
          </p>

          {/* Quick Summary Box */}
          <div className="border border-border bg-card p-6 rounded-xl mt-6">
            <p className="text-sm text-muted-foreground leading-relaxed">
              <strong>Quick Summary:</strong> QuizForge customer support and documentation center. Contact our team for technical assistance, PDF parsing queries, or account management. All inquiries receive responses within 24 to 48 hours.
            </p>
          </div>

          <div className="mt-8 border rounded-lg p-6">
            {submitted && (
              <div className="mb-6 text-sm text-foreground">
                Thank you for reaching out. We’ll get back to you shortly.
              </div>
            )}

            {submitError && (
              <div id="support-form-error" className="mb-6 text-sm text-destructive">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" aria-describedby={submitError ? 'support-form-error' : undefined}>
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  value={values.fullName}
                  onChange={handleChange('fullName')}
                  autoComplete="name"
                />
                {errors.fullName && (
                  <p className="text-sm text-destructive">{errors.fullName}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={values.email}
                  onChange={handleChange('email')}
                  autoComplete="email"
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="queryType">Query Type</Label>
                <select
                  id="queryType"
                  value={values.queryType}
                  onChange={handleChange('queryType')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="General Question">General Question</option>
                  <option value="Technical Issue">Technical Issue</option>
                  <option value="Feature Request">Feature Request</option>
                  <option value="Exam Preparation Help">Exam Preparation Help</option>
                  <option value="Other">Other</option>
                </select>
                {errors.queryType && (
                  <p className="text-sm text-destructive">{errors.queryType}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={values.message}
                  onChange={handleChange('message')}
                  placeholder="Describe your question or issue clearly, and include any relevant details."
                  rows={6}
                />
                {errors.message && (
                  <p className="text-sm text-destructive">{errors.message}</p>
                )}
              </div>

              <Button type="submit" disabled={submitting || !isDirty} className="w-full">
                {submitting ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-sm text-muted-foreground">
            Looking for quick answers? Browse our{' '}
            <Link to="/#faq" className="font-medium text-foreground hover:underline underline-offset-2">Frequently Asked Questions</Link>
            {' '}or explore{' '}
            <Link to="/blog" className="font-medium text-foreground hover:underline underline-offset-2">study guides and exam resources</Link>
            {' '}on the QuizForge blog.
          </p>
        </div>
      </div>
    </Layout>
  );
}
