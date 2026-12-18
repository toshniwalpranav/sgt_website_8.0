import { requireUser } from "@/lib/session";
import { getCurrentProject, getPeople, getSprints } from "@/lib/data";
import { isLeader } from "@/lib/rules";
import { Denied } from "@/components/denied";
import { NoProject } from "@/components/no-project";
import { StoryForm } from "./story-form";

export const metadata = { title: "New story" };

export default async function NewStoryPage() {
  const me = await requireUser();
  if (!me.canCreate) return <Denied what="creating stories" />;
  const { project } = await getCurrentProject();
  if (!project) return <NoProject canAdmin={me.canAdmin} />;
  const [people, sprints] = await Promise.all([getPeople(), getSprints(project.id)]);
  const open = sprints.filter((s) => s.state !== "completed");
  return (
    <StoryForm
      project={{ id: project.id, name: project.name, key: project.key, next: project.nextNumber }}
      people={people.filter((p) => !isLeader(p)).map((p) => ({ id: p.id, name: p.name, image: p.image, designation: p.designation, responsibility: p.responsibility }))}
      sprints={open.map((s) => ({ id: s.id, name: s.name, active: s.state === "active" }))}
    />
  );
}
