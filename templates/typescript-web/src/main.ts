// {{APP_NAME}} (TypeScript) — {{SIGNATURE}}
export interface AppMeta {
  name: string;
  id: string;
  signature: string;
}

export const meta: AppMeta = {
  name: "{{APP_NAME}}",
  id: "{{APP_ID}}",
  signature: "{{SIGNATURE}}",
};

export function bootstrap(targetId = "app"): void {
  const el = document.getElementById(targetId);
  if (el) {
    el.innerHTML = `<h1>${meta.name}</h1><p>ID : ${meta.id}</p><small>${meta.signature}</small>`;
  }
  console.log(`${meta.name} initialisé — ${meta.signature}`);
}

bootstrap();
