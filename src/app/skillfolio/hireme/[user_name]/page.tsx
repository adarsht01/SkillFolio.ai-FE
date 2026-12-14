import { CandidateChat } from "@/components/candidate-chat";

export default async function HireMePage({ params }: { params: Promise<{ user_name: string }> }) {
  const { user_name } = await params;
  return <CandidateChat userName={decodeURIComponent(user_name)} />;
}
