import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, Download, FileText, CheckCircle, XCircle, Trophy } from "lucide-react";
import { toast } from "sonner";
import { analyzeResumeForAllRoles, RoleMatchResult, getConfidenceBadgeVariant } from "@/utils/intelligentRoleDetection";

interface ProcessedResume {
  id: string;
  fileName: string;
  status: 'success' | 'failed';
  topMatches: RoleMatchResult[];
  bestMatch: RoleMatchResult | null;
}

export const BulkResumeUpload = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ProcessedResume[]>([]);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    // Validate: PDFs only and <= 5MB
    const validated = selectedFiles.filter(f => {
      if (f.type !== 'application/pdf') {
        toast.error(`${f.name} skipped (only PDF allowed)`);
        return false;
      }
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name} skipped (max 5MB)`);
        return false;
      }
      return true;
    });

    // Merge with existing and de-duplicate by name+size+lastModified
    const merged = [...files, ...validated];
    const uniqueMap = new Map<string, File>();
    for (const f of merged) {
      const key = `${f.name}-${f.size}-${f.lastModified}`;
      if (!uniqueMap.has(key)) uniqueMap.set(key, f);
    }
    const unique = Array.from(uniqueMap.values());

    setFiles(unique);
    setResults([]);

    // Reset input value to allow re-selecting the same files later
    e.currentTarget.value = "";
  };

const removeFile = (index: number) => {
  setFiles(prev => prev.filter((_, i) => i !== index));
};

const clearFiles = () => {
  setFiles([]);
  setResults([]);
};

const handleBulkUpload = async () => {
    if (files.length === 0) return;

    setProcessing(true);
    setProgress(0);
    const processedResults: ProcessedResume[] = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const matches = await analyzeResumeForAllRoles(files[i]);
        processedResults.push({
          id: `resume-${Date.now()}-${i}`,
          fileName: files[i].name,
          status: 'success',
          topMatches: matches,
          bestMatch: matches.length > 0 ? matches[0] : null
        });
      } catch (error) {
        processedResults.push({
          id: `resume-${Date.now()}-${i}`,
          fileName: files[i].name,
          status: 'failed',
          topMatches: [],
          bestMatch: null
        });
      }
      
      setProgress(((i + 1) / files.length) * 100);
    }

    setResults(processedResults);
    setProcessing(false);
    
    const successCount = processedResults.filter(r => r.status === 'success').length;
    toast.success(`Processed ${successCount}/${files.length} resumes successfully`);
  };

  const exportResults = () => {
    const csvContent = [
      ['File Name', 'Best Match Role', 'Overall Score', 'Skills Score', 'Experience Score', 'Education Score', 'Certifications Score', 'Confidence', 'Status', 'Top 3 Matches'].join(','),
      ...results.map(r => [
        `"${r.fileName}"`,
        r.bestMatch ? `"${r.bestMatch.roleName}"` : 'N/A',
        r.bestMatch?.score || 0,
        r.bestMatch?.matchBreakdown.skillsScore || 0,
        r.bestMatch?.matchBreakdown.experienceScore || 0,
        r.bestMatch?.matchBreakdown.educationScore || 0,
        r.bestMatch?.matchBreakdown.certificationsScore || 0,
        r.bestMatch?.confidenceLevel || 'N/A',
        r.status,
        `"${r.topMatches.map(m => `${m.roleName}:${m.score}%`).join('; ')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume-analysis-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Bulk Resume Upload & Analysis
        </CardTitle>
        <CardDescription>
          Upload multiple resumes and analyze them against a specific role
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium mb-2 block">Upload Resumes (PDF only, max 5MB each)</label>
          <Input
            type="file"
            accept=".pdf"
            multiple
            onChange={handleFilesChange}
            disabled={processing}
          />
          {files.length > 0 && (
            <div className="mt-3 rounded-md border bg-muted/50 p-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm">
                  Selected files: <span className="font-medium">{files.length}</span>
                </p>
                <Button variant="ghost" size="sm" onClick={clearFiles} disabled={processing}>
                  Clear all
                </Button>
              </div>
              <ul className="max-h-40 overflow-auto space-y-1">
                {files.map((f, idx) => (
                  <li key={`${f.name}-${f.size}-${f.lastModified}`} className="flex items-center justify-between text-sm">
                    <span className="truncate mr-2">{f.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{(f.size / 1024 / 1024).toFixed(2)} MB</span>
                      <Button variant="ghost" size="sm" onClick={() => removeFile(idx)} disabled={processing}>
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            onClick={handleBulkUpload}
            disabled={files.length === 0 || processing}
            className="flex-1"
          >
            {processing ? (
              "Processing..."
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Process {files.length} Resume{files.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>

          {results.length > 0 && (
            <Button onClick={exportResults} variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>

        {processing && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Processing {files.length} resumes...
            </p>
            <Progress value={progress} className="w-full" />
          </div>
        )}

        {results.length > 0 && (
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File Name</TableHead>
                  <TableHead>Best Match</TableHead>
                  <TableHead>Overall Score</TableHead>
                  <TableHead>Skills</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>Education</TableHead>
                  <TableHead>Certifications</TableHead>
                  <TableHead>Other Matches</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((resume) => (
                  <TableRow key={resume.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {resume.status === 'success' ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="max-w-[200px] truncate">{resume.fileName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {resume.bestMatch ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Trophy className="h-4 w-4 text-yellow-600" />
                            <span className="font-medium">{resume.bestMatch.roleName}</span>
                          </div>
                          <Badge variant={getConfidenceBadgeVariant(resume.bestMatch.confidenceLevel)}>
                            {resume.bestMatch.confidenceLevel}
                          </Badge>
                        </div>
                      ) : (
                        <Badge variant="outline">No Match</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {resume.bestMatch ? (
                        <span className="font-bold text-lg">{resume.bestMatch.score}%</span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {resume.bestMatch ? (
                        <div className="text-sm">
                          <span className="font-medium">{resume.bestMatch.matchBreakdown.skillsScore}%</span>
                          <div className="text-xs text-muted-foreground">40% weight</div>
                        </div>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      {resume.bestMatch ? (
                        <div className="text-sm">
                          <span className="font-medium">{resume.bestMatch.matchBreakdown.experienceScore}%</span>
                          <div className="text-xs text-muted-foreground">30% weight</div>
                        </div>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      {resume.bestMatch ? (
                        <div className="text-sm">
                          <span className="font-medium">{resume.bestMatch.matchBreakdown.educationScore}%</span>
                          <div className="text-xs text-muted-foreground">20% weight</div>
                        </div>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      {resume.bestMatch ? (
                        <div className="text-sm">
                          <span className="font-medium">{resume.bestMatch.matchBreakdown.certificationsScore}%</span>
                          <div className="text-xs text-muted-foreground">10% weight</div>
                        </div>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 max-w-[200px]">
                        {resume.topMatches.slice(1, 3).map((match, idx) => (
                          <div key={idx} className="text-xs">
                            <span className="font-medium">{match.roleName}</span>
                            <span className="text-muted-foreground ml-1">({match.score}%)</span>
                          </div>
                        ))}
                        {resume.topMatches.length === 0 && (
                          <span className="text-xs text-muted-foreground">None</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};