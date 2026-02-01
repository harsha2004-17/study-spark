import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';

const features = [
  {
    title: 'Upload Any PDF',
    description: 'Drag and drop your study materials, textbooks, or lecture notes.',
  },
  {
    title: 'AI Knowledge Extraction',
    description: 'Automatically extract key concepts, definitions, and important facts.',
  },
  {
    title: 'Smart Quiz Generation',
    description: 'Generate MCQs, true/false, and fill-in-the-blank questions instantly.',
  },
  {
    title: 'Personalized Feedback',
    description: 'Get detailed feedback on weak areas and improvement suggestions.',
  },
];

export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  return (
    <Layout>
      {/* Hero Section */}
      <section className="py-24 md:py-32">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground leading-tight">
              Transform PDFs into
              <br />
              Interactive Quizzes
            </h1>
            
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              Upload your study materials and let AI generate personalized quizzes. 
              Learn smarter with instant feedback and progress tracking.
            </p>

            <div className="mt-10 flex gap-4">
              <Link to="/auth?mode=signup">
                <Button size="lg">
                  Start Free
                </Button>
              </Link>
              <Link to="/auth">
                <Button variant="outline" size="lg">
                  Sign In
                </Button>
              </Link>
            </div>

            <div className="mt-8 text-sm text-muted-foreground">
              No credit card required · Free tier available
            </div>
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="border-t" />

      {/* Features Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-semibold text-foreground mb-4">
            How It Works
          </h2>
          <p className="text-muted-foreground mb-12 max-w-lg">
            From PDF to personalized quiz in minutes. Our AI handles the heavy lifting.
          </p>

          <div className="space-y-8">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="flex gap-6 items-start"
              >
                <span className="text-sm font-medium text-muted-foreground w-6">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-1 text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="border-t" />

      {/* CTA Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="border rounded-lg p-8 md:p-12">
            <h2 className="text-2xl font-semibold text-foreground">
              Ready to transform your learning?
            </h2>
            <p className="mt-2 text-muted-foreground">
              Join students who are learning smarter with AI-powered quizzes.
            </p>
            <div className="mt-6">
              <Link to="/auth?mode=signup">
                <Button size="lg">
                  Get Started Free
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
