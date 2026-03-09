import { ExternalLink, Globe, Database } from 'lucide-react';

interface Source {
    url: string;
    domain: string;
    title?: string | null;
    chunk_count?: number | null;
}

interface QuizSourcesProps {
    sources: Source[];
}

const DOMAIN_LABELS: Record<string, string> = {
    'wikipedia.org': 'Wikipedia',
    'geeksforgeeks.org': 'GeeksforGeeks',
    'tutorialspoint.com': 'TutorialsPoint',
    'docs.oracle.com': 'Oracle Docs',
    'docs.python.org': 'Python Docs',
    'developer.mozilla.org': 'MDN Web Docs',
    'learn.microsoft.com': 'Microsoft Learn',
};

function getDomainLabel(domain: string): string {
    for (const [key, label] of Object.entries(DOMAIN_LABELS)) {
        if (domain === key || domain.endsWith('.' + key)) return label;
    }
    if (domain.endsWith('.edu')) return domain;
    return domain;
}

export function QuizSources({ sources }: QuizSourcesProps) {
    if (!sources || sources.length === 0) return null;

    const totalChunks = sources.reduce((sum, s) => sum + (s.chunk_count || 0), 0);

    return (
        <div className="border rounded-lg p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <h2 className="font-semibold text-foreground text-sm">
                        Questions generated from verified sources
                    </h2>
                </div>
                {totalChunks > 0 && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                        <Database className="h-3 w-3" />
                        <span>{totalChunks} chunks indexed</span>
                    </div>
                )}
            </div>
            <ul className="space-y-3">
                {sources.map((src, i) => (
                    <li key={i} className="flex items-start gap-3">
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-muted text-muted-foreground whitespace-nowrap mt-0.5 shrink-0">
                            {getDomainLabel(src.domain)}
                        </span>
                        <div className="flex-1 min-w-0">
                            <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 break-all transition-colors"
                            >
                                {src.title || src.url}
                                <ExternalLink className="h-3 w-3 shrink-0 ml-0.5 flex-none" />
                            </a>
                            {src.chunk_count != null && src.chunk_count > 0 && (
                                <span className="text-xs text-muted-foreground/60 mt-0.5 block">
                                    {src.chunk_count} chunk{src.chunk_count !== 1 ? 's' : ''} · ~{Math.round((src.chunk_count * 2000) / 1000)}K chars stored
                                </span>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
            <p className="text-xs text-muted-foreground/60 mt-4 border-t pt-3">
                Source content is chunked and stored in our database to ensure every question is faithfully traceable to its original educational resource.
            </p>
        </div>
    );
}
