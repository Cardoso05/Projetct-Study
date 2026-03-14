import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { formatRelativeDate } from '@/lib/utils';

export default async function QuestionariosPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: items } = await supabase
    .from('content_items')
    .select('*, materials(title, type), subjects(name, color)')
    .eq('user_id', user!.id)
    .eq('type', 'questionario')
    .order('created_at', { ascending: false });

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-foreground">Questionários</h1>
        <p className="text-muted-foreground mt-1">
          {items?.length || 0} questionários disponíveis
        </p>
      </div>

      {!items || items.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">❓</div>
          <h3 className="font-display font-semibold text-lg text-foreground mb-2">
            Nenhum questionário ainda
          </h3>
          <p className="text-muted-foreground">
            Envie materiais na biblioteca para gerar questionários automaticamente
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((item) => {
            const questions = (item.body as any)?.questions || [];
            const mc = questions.filter((q: any) => q.type === 'multipla_escolha').length;
            const vf = questions.filter((q: any) => q.type === 'verdadeiro_falso').length;
            const disc = questions.filter((q: any) => q.type === 'dissertativa').length;

            return (
              <Link key={item.id} href={`/biblioteca/${(item as any).material_id}`}>
                <Card className="card-hover h-full">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="text-2xl">❓</div>
                      {(item as any).subjects && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full text-white font-medium flex-shrink-0"
                          style={{ backgroundColor: (item as any).subjects.color }}
                        >
                          {(item as any).subjects.name}
                        </span>
                      )}
                    </div>
                    <h3 className="font-medium text-foreground mb-1">{item.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      {questions.length} questões · {formatRelativeDate(item.created_at)}
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {mc > 0 && <Badge variant="default">{mc} M. Escolha</Badge>}
                      {vf > 0 && <Badge variant="secondary">{vf} V/F</Badge>}
                      {disc > 0 && <Badge variant="outline">{disc} Dissertativa</Badge>}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
